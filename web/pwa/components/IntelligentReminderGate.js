import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ButtonBase from "@mui/material/ButtonBase";
import { makeStyles } from "@mui/styles";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ExploreIcon from "@mui/icons-material/Explore";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import PauseCircleFilledIcon from "@mui/icons-material/PauseCircleFilled";
import HistoryIcon from "@mui/icons-material/History";

const useStyles = makeStyles((theme) => ({
  page: {
    minHeight: "100vh",
    background: "var(--background-default-grey)",
    color: "var(--text-default-grey)",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    padding: theme.spacing(3, 2, 1),
    textAlign: "center",
  },
  content: {
    maxWidth: 620,
    width: "100%",
    margin: "0 auto",
    padding: theme.spacing(2, 2, 5),
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  action: {
    borderRadius: 22,
    background: "white",
    color: "#172b4d",
    padding: theme.spacing(2),
    minHeight: 142,
    textAlign: "center",
    transition: "transform .15s ease, box-shadow .15s ease",
    "&:hover, &:focus-visible": {
      transform: "translateY(-2px)",
      boxShadow: "0 12px 24px rgba(0,0,0,.22)",
    },
  },
  icon: {
    color: "var(--text-action-high-blue-france)",
    fontSize: "2.75rem",
  },
  safety: {
    marginTop: theme.spacing(3),
    color: "#172b4d",
    backgroundColor: "#fff7db",
  },
}));

function ActionCard({ icon: Icon, label, onClick }) {
  const classes = useStyles();
  return (
    <ButtonBase
      className={classes.action}
      onClick={onClick}
      focusRipple
      aria-label={label}
    >
      <Stack spacing={0.5} alignItems="center" sx={{ width: "100%" }}>
        <Icon className={classes.icon} aria-hidden="true" />
        <Typography fontWeight={700}>{label}</Typography>
      </Stack>
    </ButtonBase>
  );
}

const REMINDERS = {
  "service-start": {
    title: "Commencer le travail",
    actions: [
      [PlayArrowIcon, "Mission", "start"],
      [ExploreIcon, "Tournée", "start"],
      [EventBusyIcon, "Pas aujourd'hui", "not-working"],
    ],
  },
  "service-end": {
    title: "Fin de journée",
    actions: [
      [CheckCircleIcon, "Terminer", "confirm"],
      [AccessTimeIcon, "Continuer", "later"],
      [HistoryIcon, "Dans 10 min", "done"],
    ],
  },
  "break-resume": {
    title: "Fin de pause",
    actions: [
      [PlayArrowIcon, "Choisir l’activité", "confirm"],
      [AccessTimeIcon, "Rester en pause", "later"],
      [HistoryIcon, "Dans 10 min", "done"],
    ],
  },
  break: {
    title: "Prendre une pause",
    actions: [
      [PauseCircleFilledIcon, "Prendre une pause", "confirm"],
      [AccessTimeIcon, "Plus tard", "later"],
      [HistoryIcon, "Déjà prise", "done"],
    ],
  },
};

export default function IntelligentReminderGate({
  open,
  kind,
  onClose,
  onStartMission,
  onNotWorkingToday,
}) {
  const classes = useStyles();
  const reminder = REMINDERS[kind];
  if (!reminder) return null;

  const choose = (action) => {
    if (action === "start") onStartMission?.();
    if (action === "not-working") onNotWorkingToday?.();
    onClose?.(action);
  };

  return (
    <Dialog
      fullScreen
      open={Boolean(open)}
      onClose={() => choose("dismiss")}
      aria-labelledby="preventive-reminder-title"
    >
      <Box className={classes.page}>
        <DialogTitle id="preventive-reminder-title" className={classes.header}>
          {reminder.title}
        </DialogTitle>
        <DialogContent className={classes.content}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            {reminder.actions.map(([icon, label, action]) => (
              <ActionCard
                key={label}
                icon={icon}
                label={label}
                onClick={() => choose(action)}
              />
            ))}
          </Stack>
          <Alert severity="warning" className={classes.safety}>
            Ne manipulez pas votre téléphone en conduisant. Arrêtez-vous dans un
            endroit sûr avant de répondre.
          </Alert>
          <Button sx={{ mt: 2 }} onClick={() => choose("dismiss")}>
            Fermer le rappel
          </Button>
        </DialogContent>
      </Box>
    </Dialog>
  );
}
