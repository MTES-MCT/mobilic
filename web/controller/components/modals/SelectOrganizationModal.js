import React from "react";
import Modal from "../../../common/Modal";
import { Select } from "../../../common/forms/Select";
import { Button } from "@codegouvfr/react-dsfr/Button";
import { useApi } from "common/utils/api";
import { useLoadingScreen } from "common/utils/loading";
import { formatApiError } from "common/utils/errors";
import { useSnackbarAlerts } from "../../../common/Snackbar";
import { useStoreSyncedWithLocalStorage } from "common/store/store";
import { syncControllerUser } from "../../utils/loadControllerUserData";
import {
  ORGANIZATIONAL_UNIT_CONTACT_CANDIDATES_QUERY,
  CONTROLLER_SELECT_ORGANIZATIONAL_UNIT_CONTACT,
} from "common/utils/apiQueries/controller";

export default function SelectOrganizationModal({ open }) {
  const api = useApi();
  const store = useStoreSyncedWithLocalStorage();
  const alerts = useSnackbarAlerts();
  const withLoadingScreen = useLoadingScreen();

  const [candidates, setCandidates] = React.useState([]);
  const [selectedId, setSelectedId] = React.useState("");
  const [showError, setShowError] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setSelectedId("");
      setShowError(false);
      void (async () => {
        try {
          const res = await api.graphQlQuery(
            ORGANIZATIONAL_UNIT_CONTACT_CANDIDATES_QUERY,
            {},
            { context: { nonPublicApi: true } },
          );
          setCandidates(res.data.organizationalUnitContactCandidates);
        } catch (err) {
          alerts.error(formatApiError(err), "", 6000);
        }
      })();
    }
  }, [open]);

  const handleLater = () => store.dismissOrganizationalUnitModal();

  const handleSubmit = () =>
    withLoadingScreen(async () => {
      if (!selectedId) {
        setShowError(true);
        return;
      }
      try {
        const res = await api.graphQlMutate(
          CONTROLLER_SELECT_ORGANIZATIONAL_UNIT_CONTACT,
          { organizationalUnitContactId: Number.parseInt(selectedId) },
          { context: { nonPublicApi: true } },
        );
        await syncControllerUser(
          res.data.controllerSelectOrganizationalUnitContact,
          api,
          store,
        );
        alerts.success("Organisme de rattachement enregistré", "", 6000);
      } catch (err) {
        alerts.error(formatApiError(err), "", 6000);
      }
    });

  return (
    <Modal
      open={open}
      handleClose={handleLater}
      title="Renseignez votre service de rattachement"
      size="sm"
      content={
        <>
          <p>
            Indiquez le service auquel vous êtes rattaché. Vos contrôles seront
            associés à ce service.
          </p>
          <Select
            label="Service de rattachement"
            required
            nativeSelectProps={{
              onChange: (e) => {
                setSelectedId(e.target.value);
                setShowError(false);
              },
              value: selectedId,
              name: "organizationalUnitContactId",
            }}
            state={showError ? "error" : "default"}
            stateRelatedMessage="Sélectionnez votre service de rattachement."
          >
            <option value="" disabled>
              Sélectionner un service
            </option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.organizationalUnit}
              </option>
            ))}
          </Select>
        </>
      }
      actions={
        <>
          <Button priority="secondary" onClick={handleLater}>
            Plus tard
          </Button>
          <Button priority="primary" onClick={handleSubmit}>
            Enregistrer
          </Button>
        </>
      }
    />
  );
}
