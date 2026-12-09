import React from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
} from "@mui/material";
import { Input } from "../../common/forms/Input";
import { SimpleToggleSetting } from "./Setting";

const DAYS = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];
const TIME_FIELDS = {
  start_time: "Début de service indicatif",
  end_time: "Fin de service indicative",
  break_reminder_time: "Premier rappel de pause (facultatif)",
};

function editableConfig(config) {
  return {
    ...config,
    start_time: config?.start_time ?? "",
    end_time: config?.end_time ?? "",
    break_reminder_time: config?.break_reminder_time ?? "",
    break_duration_minutes: config?.break_duration_minutes ?? 60,
    work_days: config?.work_days ?? [],
    manager_alerts_enabled: config?.manager_alerts_enabled ?? false,
  };
}

export default function IntelligentNotificationsSetting({
  enabled,
  config,
  submitSettingChange,
}) {
  const [values, setValues] = React.useState(() => editableConfig(config));
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState(false);

  React.useEffect(() => {
    setValues(editableConfig(config));
  }, [config]);

  function update(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError(false);
    try {
      await submitSettingChange("intelligentNotificationsConfig", values);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ width: "100%" }}>
      <SimpleToggleSetting
        name="intelligentNotificationsEnabled"
        label="Rappels préventifs"
        value={Boolean(enabled)}
        description="Les rappels proposent une action au salarié. Ils ne modifient ni les activités ni les seuils réglementaires de Mobilic."
        submitSettingChange={submitSettingChange}
      />
      {enabled && (
        <Box component="form" onSubmit={save} sx={{ maxWidth: 480, pl: 1 }}>
          <p className="fr-text--sm">
            Les heures sont facultatives et exprimées dans le fuseau
            Europe/Paris. Avant l’activation, informez les salariés concernés de
            l’usage de ces rappels.
          </p>
          <Stack spacing={1}>
            {Object.entries(TIME_FIELDS).map(([field, label]) => (
              <Input
                key={field}
                label={label}
                nativeInputProps={{
                  type: "time",
                  value: values[field],
                  onChange: (event) => update(field, event.target.value),
                }}
              />
            ))}
            <fieldset>
              <legend>Jours du rappel de début</legend>
              {DAYS.map((day, index) => (
                <FormControlLabel
                  key={day}
                  label={day}
                  control={
                    <Checkbox
                      checked={values.work_days.includes(index)}
                      onChange={(event) => {
                        update(
                          "work_days",
                          event.target.checked
                            ? [...values.work_days, index]
                            : values.work_days.filter(
                                (value) => value !== index,
                              ),
                        );
                      }}
                    />
                  }
                />
              ))}
            </fieldset>
            <Input
              label="Délai du rappel de reprise (minutes)"
              nativeInputProps={{
                type: "number",
                min: 1,
                max: 240,
                required: true,
                value: values.break_duration_minutes,
                onChange: (event) =>
                  update("break_duration_minutes", event.target.value),
              }}
            />
            <FormControlLabel
              label="Activer les alertes dans l’espace de gestion habilité"
              control={
                <Checkbox
                  checked={values.manager_alerts_enabled}
                  onChange={(event) =>
                    update("manager_alerts_enabled", event.target.checked)
                  }
                />
              }
            />
            <p className="fr-text--sm">
              Les alertes servent à vérifier une saisie et sont conservées sept
              jours. Aucune identité n’apparaît dans la notification du
              gestionnaire.
            </p>
            {saveError && (
              <Alert severity="error">
                Les paramètres n’ont pas été enregistrés.
              </Alert>
            )}
            <Button type="submit" disabled={saving}>
              Enregistrer les paramètres des rappels
            </Button>
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
