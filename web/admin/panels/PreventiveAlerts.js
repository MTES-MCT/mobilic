import React from "react";
import {
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { usePanelStyles } from "./Company";
import { useAdminStore } from "../store/store";
import { useLocation } from "react-router-dom";
import { useApi } from "common/utils/api";
import { ADMIN_PREVENTIVE_ALERTS_QUERY } from "common/utils/apiQueries/admin";
import { formatDateTimeLiteral } from "common/utils/time";

const useStyles = makeStyles((theme) => ({
  title: { ...theme.typography.h4, fontSize: "1.375rem" },
  empty: { color: theme.palette.text.secondary, padding: theme.spacing(2) },
}));

const alertLabels = {
  manager_service_start_escalation: "Début de service non confirmé",
  manager_break_escalation: "Pause non enregistrée",
  manager_service_end_escalation: "Fin de service non confirmée",
};

export default function PreventiveAlerts({ company }) {
  const classes = usePanelStyles();
  const localClasses = useStyles();
  const { userId } = useAdminStore();
  const api = useApi();
  const location = useLocation();
  const companyId = company.id;
  const selectedEvent = new URLSearchParams(location.search).get("event");
  const [result, setResult] = React.useState(null);

  React.useEffect(() => {
    let stopped = false;
    let nextRefresh;
    async function refresh() {
      try {
        const response = await api.graphQlQuery(ADMIN_PREVENTIVE_ALERTS_QUERY, {
          id: userId,
          companyIds: [companyId],
        });
        const companyData = response.data.user.adminedCompanies.find(
          (item) => item.id === companyId,
        );
        if (!stopped) {
          setResult({
            companyId,
            userId,
            alerts: companyData?.preventiveAlerts ?? [],
          });
        }
      } catch {
        if (!stopped) setResult({ companyId, userId, error: true });
      } finally {
        if (!stopped) nextRefresh = setTimeout(refresh, 30000);
      }
    }
    if (userId && companyId) void refresh();
    return () => {
      stopped = true;
      clearTimeout(nextRefresh);
    };
  }, [api, companyId, userId]);

  const currentResult =
    result?.companyId === companyId && result.userId === userId ? result : null;
  const alerts = currentResult?.alerts ?? [];
  let emptyMessage = "Aucune alerte pour cette entreprise.";
  if (!currentResult) emptyMessage = "Chargement des alertes…";
  if (currentResult?.error)
    emptyMessage = "Les alertes sont momentanément indisponibles.";

  return (
    <Box p={3}>
      <div className={classes.title}>
        <h2 className={localClasses.title}>Alertes préventives</h2>
      </div>
      <hr />
      {!currentResult || currentResult.error || alerts.length === 0 ? (
        <p className={localClasses.empty}>{emptyMessage}</p>
      ) : (
        <Table size="small" aria-label="Alertes préventives">
          <TableHead>
            <TableRow>
              <TableCell>Salarié</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>État</TableCell>
              <TableCell>Échéance</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {alerts.map((alert) => (
              <TableRow
                key={alert.id}
                selected={String(alert.id) === selectedEvent}
              >
                <TableCell>{alert.workerName || "Salarié"}</TableCell>
                <TableCell>{alertLabels[alert.kind]}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={
                      alert.status === "sent"
                        ? "Notification envoyée"
                        : "Visible ici"
                    }
                  />
                </TableCell>
                <TableCell>
                  {alert.scheduledFor
                    ? formatDateTimeLiteral(alert.scheduledFor, true)
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  );
}
