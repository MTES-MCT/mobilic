import React from "react";
import { ActivitySwitch } from "../components/ActivitySwitch";
import { resolveTeamAt } from "common/utils/coworkers";
import { CurrentActivityOverview } from "../components/CurrentActivityOverview";
import { MissionDetails } from "../components/MissionDetails";
import Box from "@mui/material/Box";
import { ACTIVITIES, ACTIVITIES_OPERATIONS } from "common/utils/activities";
import { now } from "common/utils/time";
import { Button } from "@codegouvfr/react-dsfr/Button";
import { useModals } from "common/utils/modals";
import { missionLastLessThanAMinute } from "common/utils/mission";
import Notice from "../../common/Notice";
import { MobilicHeader } from "../../common/Header";
import { useSnackbarAlerts } from "../../common/Snackbar";
import { useHistory, useLocation } from "react-router-dom";
import IntelligentReminderGate from "../components/IntelligentReminderGate";

export function CurrentActivity({
  latestActivity,
  currentMission,
  pushNewTeamActivityEvent,
  updateMissionVehicle,
  registerKilometerReading,
  editActivityEvent,
  editVehicle,
  endMission,
  cancelMission,
  previousMissionEnd,
  openEndMissionModal,
}) {
  const currentTeam = resolveTeamAt(currentMission.teamChanges, now());
  const modals = useModals();
  const alerts = useSnackbarAlerts();

  const history = useHistory();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const settings = currentMission.company?.settings;
  const [currentTime, setCurrentTime] = React.useState(now);
  const [dismissedPause, setDismissedPause] = React.useState(null);
  const [snooze, setSnooze] = React.useState(null);
  const isPaused = Boolean(latestActivity.endTime);
  const breakMinutes =
    settings?.intelligentNotificationsConfig?.break_duration_minutes ?? 60;
  const pauseDue =
    isPaused &&
    dismissedPause !== latestActivity.endTime &&
    currentTime >= latestActivity.endTime + breakMinutes * 60;
  const linkedReminder =
    Number(params.get("reminderCompany")) === currentMission.company?.id &&
    currentTime < Number(params.get("reminderUntil"))
      ? params.get("intelligentReminder")
      : null;
  const reminderKind =
    linkedReminder ||
    (snooze?.missionId === currentMission.id && currentTime >= snooze.at
      ? snooze.kind
      : null) ||
    (pauseDue ? "break-resume" : null);
  const showReminder =
    Boolean(settings?.intelligentNotificationsEnabled) &&
    (reminderKind === "service-end" ||
      (reminderKind === "break" && !isPaused) ||
      (reminderKind === "break-resume" && isPaused));

  // We force re-rendering every X sec to update timers
  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const beginBreak = async () => {
    await editActivityEvent(
      latestActivity,
      ACTIVITIES_OPERATIONS.update,
      latestActivity.startTime,
      now(),
      null,
      !currentMission.submittedBySomeoneElse,
    );
  };

  const beginBreakIfPossible = async () => {
    if (missionLastLessThanAMinute(currentMission)) {
      modals.open("confirmation", {
        textButtons: true,
        content: (
          <Notice
            type="warning"
            description="La première activité ayant duré moins d'une minute, passer en pause
            maintenant annulera votre mission en cours."
          />
        ),
        title: "Confirmer la pause",
        handleConfirm: beginBreak,
      });
    } else {
      await beginBreak();
    }
  };

  function finishWork(endTime) {
    openEndMissionModal({
      mission: currentMission,
      team: currentTeam,
      missionEndTime: endTime,
      latestActivityEndOrStartTime:
        latestActivity.endTime || latestActivity.startTime,
    });
  }

  function handleReminder(action) {
    params.delete("intelligentReminder");
    params.delete("reminderCompany");
    params.delete("reminderUntil");
    params.delete("action");
    history.replace({ ...location, search: params.toString() });
    setSnooze(null);
    if (reminderKind === "break-resume")
      setDismissedPause(latestActivity.endTime);
    if (
      (reminderKind === "break" && action === "later") ||
      (reminderKind !== "break" && action === "done")
    ) {
      setSnooze({
        missionId: currentMission.id,
        kind: reminderKind,
        at: now() + 600,
      });
    }
    if (reminderKind === "break" && action === "confirm") {
      void alerts.withApiErrorHandling(
        beginBreakIfPossible,
        "reminder-start-break",
      );
    }
    if (reminderKind === "break" && action === "done") {
      history.push(`/app/history?mission=${currentMission.id}`);
    }
    if (reminderKind === "service-end" && action === "confirm")
      finishWork(now());
  }

  return (
    <>
      <MobilicHeader forceMobile />
      <IntelligentReminderGate
        open={showReminder}
        kind={reminderKind}
        onClose={handleReminder}
      />
      <CurrentActivityOverview
        currentDayStart={currentMission.startTime}
        currentMission={currentMission}
        latestActivity={latestActivity}
      />
      <ActivitySwitch
        team={currentTeam}
        latestActivity={latestActivity}
        pushActivitySwitchEvent={async (
          activityType,
          driverId = null,
          vehicle = null,
          kilometerReading = null,
        ) =>
          activityType === ACTIVITIES.break.name
            ? beginBreakIfPossible()
            : await Promise.all([
                vehicle
                  ? updateMissionVehicle({ mission: currentMission, vehicle })
                  : Promise.resolve(null),
                kilometerReading && currentMission.startLocation
                  ? registerKilometerReading({
                      mission: currentMission,
                      location: currentMission.startLocation,
                      isStart: true,
                      kilometerReading,
                    })
                  : null,
                pushNewTeamActivityEvent({
                  activityType,
                  driverId,
                  missionId: currentMission.id,
                  team: currentMission.submittedBySomeoneElse
                    ? []
                    : currentTeam,
                  startTime: now(),
                }),
              ])
        }
        endMission={finishWork}
        requireVehicle={!currentMission.vehicle}
        company={currentMission.company}
      />
      <Box pt={3} />
      <MissionDetails
        mission={currentMission}
        editActivityEvent={editActivityEvent}
        hideExpenditures
        hideValidations
        hideHistory
        hideComments
        editVehicle={(vehicle) =>
          editVehicle({ mission: currentMission, vehicle })
        }
        previousMissionEnd={previousMissionEnd}
        createActivity={(args) =>
          pushNewTeamActivityEvent({ ...args, switchMode: false })
        }
        changeTeam={(updatedCoworkers) =>
          updatedCoworkers.forEach((cw) => {
            if (cw.enroll) {
              pushNewTeamActivityEvent({
                activityType: latestActivity ? latestActivity.type : null,
                missionId: currentMission.id,
                startTime: now(),
                team: [cw.id],
                driverId: -1,
              });
            } else {
              endMission({
                endTime: now(),
                mission: currentMission,
                userId: cw.id,
              });
            }
          })
        }
        isMissionEnded={false}
        editKilometerReading={registerKilometerReading}
        titleProps={{ component: "h2" }}
      />
      <Box display="flex" justifyContent="center" pb="56px">
        <Button
          priority="secondary"
          onClick={() =>
            modals.open("abandonMission", {
              handleSubmit: async () => {
                modals.close("abandonMission");
                await cancelMission(currentMission);
              },
            })
          }
        >
          Abandonner la mission
        </Button>
      </Box>
    </>
  );
}
