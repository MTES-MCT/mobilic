import React from "react";
import { useApi } from "common/utils/api";
import { makeStyles } from "@mui/styles";
import { usePanelStyles } from "./Company";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import { SimpleToggleSetting } from "../components/Setting";
import { useAdminStore } from "../store/store";
import { ADMIN_ACTIONS } from "../store/reducers/root";
import { OtherTask } from "../components/OtherTask";
import { EDIT_COMPANY_SETTINGS_MUTATION } from "common/utils/apiQueries/admin";
import { isoFormatLocalDate } from "common/utils/time";
import IntelligentNotificationsSetting from "../components/IntelligentNotificationsSetting";

const useStyles = makeStyles((theme) => ({
  title: {
    ...theme.typography.h4,
    fontSize: "1.375rem",
  },
}));

export default function SettingAdmin({ company }) {
  const api = useApi();
  const adminStore = useAdminStore();

  async function submitSettingChange(name, value) {
    const response = await api.graphQlMutate(
      EDIT_COMPANY_SETTINGS_MUTATION,
      { [name]: value, companyId: company.id },
      { context: { nonPublicApi: true } },
    );
    const payload = response.data.editCompanySettings.settings;
    adminStore.dispatch({
      type: ADMIN_ACTIONS.updateSettings,
      payload: { settings: payload },
    });
  }

  const todayStr = isoFormatLocalDate(new Date());

  const hasActiveTemporaryEmployments = React.useMemo(() => {
    return adminStore.employments.some(
      (e) =>
        e.companyId === company.id &&
        e.isTemporary &&
        e.endDate &&
        e.endDate > todayStr,
    );
  }, [adminStore.employments, company.id, todayStr]);

  const temporaryToggleDisabled =
    adminStore.settings.allowTemporaryEmployees &&
    hasActiveTemporaryEmployments;

  const classes = usePanelStyles();
  const localClasses = useStyles();

  return (
    <>
      <div className={classes.title}>
        <h2 className={localClasses.title}>Paramètres</h2>
      </div>
      <hr />
      <List>
        <ListItem>
          <OtherTask
            otherTaskLabel={adminStore.settings.otherTaskLabel}
            allowOtherTask={adminStore.settings.allowOtherTask}
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="allowTeamMode"
            label="Mode équipe"
            value={adminStore.settings.allowTeamMode}
            description="Lors de missions en équipe ce mode donne la possibilité à l'un des équipiers d'enregistrer le temps de travail pour toute l'équipe (au lieu que chacun enregistre son propre temps de travail séparément). Chaque équipier doit toutefois valider individuellement les informations à la fin de la mission."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="requireSupportActivity"
            label="Temps d'accompagnement"
            value={adminStore.settings.requireSupportActivity}
            description="Permet la distinction entre temps de conduite et temps d'accompagnement (c'est le temps passé à bord du véhicule lorsque quelqu'un d'autre conduit). Les travailleurs doivent préciser s'ils sont conducteurs ou non à chaque fois qu'ils sélectionnent l'activité Déplacement. Pour certaines entreprises le temps d'accompagnement est soumis à une rémunération spéciale (dans le déménagement par exemple)."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="allowTransfers"
            label="Temps de liaison"
            value={adminStore.settings.allowTransfers}
            description="Durée des trajets vers et au retour des lieux de chantier de déménagement au moyen du train, du ferry de l'autocar ou de l'avion (heure de départ - heure d'arrivée). Ces temps de liaison ne sont pas comptabilisés dans le temps de travail effectif."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="requireKilometerData"
            label="Saisie du kilométrage"
            value={adminStore.settings.requireKilometerData}
            description="Exige le relevé du compteur kilométrique du véhicule en début et fin de mission, conformément aux exigences du Livret Individuel de Contrôle. Pour certains secteurs tels que le déménagement cette donnée n'est toutefois plus demandée."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="requireExpenditures"
            label="Saisie des frais"
            value={adminStore.settings.requireExpenditures}
            description="La gestion des frais de déplacement se fait dans Mobilic. Les travailleurs mobiles saisissent leurs frais en fin de mission et ceux-ci sont rendus visibles pour le gestionnaire (et présents dans les exports des données d'activité)."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="requireMissionName"
            label="Nom de mission obligatoire"
            value={adminStore.settings.requireMissionName}
            description="A la création d'une mission, le travailleur mobile doit obligatoirement saisir un nom pour celle-ci. Ce nom sera ensuite repris dans l'interface du gestionnaire pour un suivi plus fin du temps de travail et une meilleure visibilité dans les outils de reporting."
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
        <hr />
        <ListItem>
          <SimpleToggleSetting
            name="allowTemporaryEmployees"
            label="Rattachement temporaire"
            value={adminStore.settings.allowTemporaryEmployees}
            description="Permet d'ajouter des salariés temporaires en définissant une date de fin de rattachement. À cette date, le salarié est automatiquement détaché de l'entreprise."
            submitSettingChange={submitSettingChange}
            disabled={temporaryToggleDisabled}
            hint={
              temporaryToggleDisabled
                ? "Vous ne pouvez pas désactiver cette option tant que des salariés temporaires sont rattachés ou invités. Détachez-les ou annulez leurs invitations au préalable."
                : undefined
            }
          />
        </ListItem>
        <hr />
        <ListItem>
          <IntelligentNotificationsSetting
            enabled={adminStore.settings.intelligentNotificationsEnabled}
            config={adminStore.settings.intelligentNotificationsConfig}
            submitSettingChange={submitSettingChange}
          />
        </ListItem>
      </List>
    </>
  );
}
