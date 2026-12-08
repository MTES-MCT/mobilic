import React from "react";
import PropTypes from "prop-types";
import {
  formatTimer,
  getStartOfWeek,
  prettyFormatMonth,
  textualPrettyFormatDay,
  textualPrettyFormatWeek
} from "common/utils/time";
import { formatPersonName } from "common/utils/coworkers";
import { formatExpendituresAsOneString } from "common/utils/expenditures";
import { makeStyles } from "@mui/styles";
import { MissionNamesList } from "./MissionNamesList";
import { useMissionDrawer } from "../drawers/MissionDrawer";
import { useMatomo } from "@datapunt/matomo-tracker-react";
import { useDayDrawer } from "../drawers/DayDrawer";
import { useAdminStore } from "../store/store";
import { Badge } from "@codegouvfr/react-dsfr/Badge";
import { cx } from "@codegouvfr/react-dsfr/tools/cx";
import { OPEN_WORKDAY_DRAWER } from "common/utils/matomoTags";
import { AugmentedTable } from "./AugmentedTable";
import { Tooltip } from "@codegouvfr/react-dsfr/Tooltip";
import {
  missionToValidationEntries,
  entryToBeValidatedByAdmin
} from "../selectors/validationEntriesSelectors";
import { RunningTag, ToValidateTag, ValidatedTag, WaitingTag, DeletedTag, AllValidatedTag } from "../drawers/Tags";
import {
  MISSION_STATUS,
  computeMissionStatus,
  DEFAULT_VISIBLE_MISSION_STATUSES
} from "../utils/missionsStatus";
import { MissionStatusTagBtn } from "./MissionStatusTagBtn";
import { MissionStatusFilter } from "./MissionStatusFilter";
import { ValidateMissionButton } from "./ValidateMissionButton";
import CircularProgress from "@mui/material/CircularProgress";
import { fr } from "@codegouvfr/react-dsfr";
import { getThresholds, getThresholdDisplay } from "../utils/weeklyThresholds";

const STATUS_VALUE_TO_KEY = Object.fromEntries(
  Object.entries(MISSION_STATUS).map(([key, value]) => [value, key])
);

const useStyles = makeStyles((theme) => ({
  expenditures: {
    padding: theme.spacing(4)
  },
  workTimeModal: {
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2),
    paddingRight: theme.spacing(4),
    paddingLeft: theme.spacing(4)
  },
  loadMoreIndicator: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing(1),
    padding: theme.spacing(2)
  }
}));

const LOAD_MORE_ROW_THRESHOLD = 15;

const ThresholdValue = ({ value, formatted, thresholdKey, thresholds }) => {
  const display = getThresholdDisplay(value, thresholdKey, thresholds);
  if (!display) return formatted;
  return (
    <Tooltip title={display.tooltip}>
      <span style={{ color: display.color }}>
        <span className={cx("fr-icon--sm", display.icon)} aria-hidden="true" />{" "}
        {formatted}
      </span>
    </Tooltip>
  );
};

const InfractionsWaiting = ({ tooltipTitle }) => (
  <Tooltip title={tooltipTitle}>
    <span
      className={cx("fr-icon--sm", "fr-icon-time-line")}
      style={{ color: "var(--background-flat-blue-france)" }}
    />
  </Tooltip>
);

const InfractionsNumber = ({ nbAlerts }) => (
  <Badge severity={nbAlerts ? "error" : "success"} noIcon>
    {nbAlerts ? (
      <>
        <span
          className={cx("fr-icon-warning-fill", "fr-icon--xs", "fr-mr-1v")}
          aria-hidden="true"
        />
        {nbAlerts}
      </>
    ) : (
      nbAlerts
    )}
  </Badge>
);

const formatInfractions = (_, entry) => {
  const missionStatus = entry.statusKey ? entry.statusKey : null;
  const isValidatedMissionStatus =
    missionStatus === MISSION_STATUS.validated;

  if (!entry.totalWork) {
    return null;
  }
  // Deleted missions have nothing to validate, so no infractions indicator.
  if (missionStatus === MISSION_STATUS.deleted) {
    return null;
  }
  // if worker has more recent missions in the same day for which infractions are being computed, so we don't display anything to avoid confusion
  if (entry.hasHiddenInfractionsBecauseNewerMissionExists) {
    return null;
  }
  // If a user has multiple missions on the same day and not all of them are validated,
  // we display the "waiting validation" icon to make it clear that infractions are
  // hidden because some missions are still unvalidated, not because there are none.
  if (!entry.regulationComputations  || isValidatedMissionStatus) {
    const tooltipTitle = isValidatedMissionStatus
      ? "Autre(s) mission(s) en attente de validation"
      : "Mission(s) en attente de validation";
    return <InfractionsWaiting tooltipTitle={tooltipTitle} />;
  }
  return (
    <InfractionsNumber
      nbAlerts={entry.regulationComputations.nbAlertsDailyAdmin}
    />
  );
};

const formatDailyInfractions = (_, entry) => {
  if (!entry.totalWork) {
    return null;
  }
  return <InfractionsNumber nbAlerts={entry.dailyAlerts} />;
};

const formatWeeklyInfractions = (_, entry) => {
  if (!entry.totalWork) {
    return null;
  }
  return <InfractionsNumber nbAlerts={entry.weeklyAlerts} />;
};

const formatStatus = (status, entry, openMission, openWorkday) => {
  let tag = null;

  if (!status || !entry || !openMission) {
    return null;
  }
  const missionId = Object.keys(entry.missionNames)[0]

  switch (status) {
    case MISSION_STATUS.ongoing:
      tag = <RunningTag/>;
      break;
    case MISSION_STATUS.toValidateAdmin:
      tag = <ToValidateTag printIcon={false} />;
      break;
    case MISSION_STATUS.waitingWorker:
      tag = <WaitingTag/>;
      break;
    case MISSION_STATUS.validated:
      tag = <ValidatedTag/>;
      break;
    case MISSION_STATUS.allValidated:
      tag = <AllValidatedTag/>;
      break;
    case MISSION_STATUS.deleted:
      tag = <DeletedTag/>;
      break;
  }
  return (
    <MissionStatusTagBtn
      missionId={missionId}
      openWorkDay={
        status === MISSION_STATUS.allValidated
          ? () => openWorkday(entry)
          : null
      }
      openMission={status === MISSION_STATUS.allValidated ? null : openMission}
    >
      {tag}
    </MissionStatusTagBtn>
  );
};

const formatMissionNamesList = (_, entry, openMission) => {
  if (!entry.missionNames || !entry.statusKey || !openMission) {
    return null;
  }

  const missionNames = entry.missionNames;
  const missionsStatus = entry.statusKey;
  const missionsAreClickable =
    missionsStatus !== MISSION_STATUS.allValidated;

  return (
    <MissionNamesList
      missionNames={missionNames}
      openMission={missionsAreClickable ? openMission : null}
    />
  );
};

const getStatusForEntry = (
  entry,
  missionsById,
  currentUserId,
  openMission
) => {
  if (
    !entry ||
    !missionsById ||
    currentUserId === null ||
    currentUserId === undefined ||
    !openMission
  ) {
    return null;
  }

  // 1. Get all missions associated to the entry
  // Get missions ids from entry
  const missionsIds = Object.keys(entry.missionNames);
  // Get missions from ids
  const missions = missionsIds.map(id => missionsById[id])

  // 2.If missions found, determine status
  if (missions.length === 0)
    return null;

  const validationEntries = missions.flatMap((mission) =>
    missionToValidationEntries(mission)
  );

  return computeMissionStatus(validationEntries, currentUserId);
};

const getMostRecentMissionId = (entry, missionsById, missionIds) => {
  let mostRecentMissionId = 0;
  let missionStartTime = null;

  for (const missionId of missionIds) {
    const missionStart = missionsById[missionId]?.startTime;

    if (!missionStart) {
      return null;
    }

    if (
      missionStartTime === null ||
      Number(missionStart) > Number(missionStartTime)
    ) {
      mostRecentMissionId = missionId;
      missionStartTime = missionStart;
    }
  }

  return mostRecentMissionId;
};

const getMissionStatuses = (wte, missionsById, currentUserId, openMission) =>
      Object.keys(wte.missionNames || {}).map((missionId) => {
        const mission = missionsById[missionId];

        if (!mission) {
          return null;
        }

        return getStatusForEntry(
          {
            missionNames: { [missionId]: wte.missionNames[missionId] },
            user: wte.user,
            endTime: mission.endTime
          },
          missionsById,
          currentUserId,
          openMission
        );
      })

const buildAllValidatedEntry = (wte) => ({
  ...wte,
  rest: wte.rest || null,
  service: wte.service || null,
  totalWork: wte.totalWork || null,
  regulationComputations: wte.regulationComputations || null,
  id: wte.user.id + wte.periodStart.toString(),
  workerName: formatPersonName(wte.user),
  statusKey: MISSION_STATUS.allValidated,
  selectable: true
});

const buildMissionEntry = (
  wte,
  missionId,
  missionsById,
  currentUserId,
  openMission,
  mostRecentMissionId
) => {
  const mission = missionsById[missionId];

  if (!mission) {
    return null;
  }

  const userStats = mission.userStats?.[wte.user.id];

  return {
    ...wte,
    missionNames: { [missionId]: wte.missionNames[missionId] },
    rest: userStats ? userStats.breakDuration : null,
    service: userStats ? userStats.service : null,
    totalWork: userStats ? userStats.totalWorkDuration : null,
    regulationComputations:
      missionId === mostRecentMissionId ? wte.regulationComputations : null,
    hasHiddenInfractionsBecauseNewerMissionExists: missionId !== mostRecentMissionId,
    id: wte.user.id + wte.periodStart.toString() + missionId,
    workerName: formatPersonName(wte.user),
    statusKey: getStatusForEntry(
      {
        missionNames: { [missionId]: mission.name },
        user: wte.user,
        endTime: mission.endTime
      },
      missionsById,
      currentUserId,
      openMission
    ),
    selectable: true
  };
};

const preFormatWorkTimeEntries = (
  workTimeEntries,
  missionsById,
  currentUserId,
  openMission,
  period
) => {
  // Mission-level rows only make sense for the day view; week/month entries are already aggregated per employee.
  if (period !== "day") {
    return workTimeEntries.map((wte) => ({
      ...wte,
      id: wte.user.id + wte.periodStart.toString(),
      workerName: formatPersonName(wte.user),
      selectable: true
    }));
  }

  return workTimeEntries.flatMap((wte) => {
    const missionIds = Object.keys(wte.missionNames || {});
    const mostRecentMissionId = getMostRecentMissionId(
      wte,
      missionsById,
      missionIds
    );
    const missionsStatus = getMissionStatuses(
      wte,
      missionsById,
      currentUserId,
      openMission
    );
    const nonDeletedStatuses = missionsStatus.filter(
      (status) => status !== MISSION_STATUS.deleted
    );
    const areAllMissionsValidated =
      nonDeletedStatuses.length > 0 &&
      nonDeletedStatuses.every(
        (status) => status === MISSION_STATUS.validated
      );

    if (areAllMissionsValidated) {
      return [buildAllValidatedEntry(wte)];
    }

    const entries = missionIds
      .map((missionId) =>
        buildMissionEntry(
          wte,
          missionId,
          missionsById,
          currentUserId,
          openMission,
          mostRecentMissionId
        )
      )
      .filter(Boolean);

    if (entries.length === 0) {
      return [{
        ...wte,
        rest: wte.rest || null,
        service: wte.service || null,
        totalWork: wte.totalWork || null,
        regulationComputations: wte.regulationComputations || null,
        id: wte.user.id + wte.periodStart.toString(),
        workerName: formatPersonName(wte.user),
        statusKey: null,
        selectable: true
      }];
    }

    return entries;
  });
};

const onRowClick = (entry, trackEvent, openWorkday, openMission) => {
  if (!entry.day || trackEvent === null || openWorkday === null || openMission === null) {
    return false;
  }

  trackEvent(OPEN_WORKDAY_DRAWER);

  if (entry.statusKey && entry.statusKey !== MISSION_STATUS.allValidated) {
    openMission(Object.keys(entry.missionNames)[0]);
    return true;
  }

  openWorkday(entry);
  return true;
}

export function WorkTimeTable({
  period,
  workTimeEntries,
  missionsById,
  className,
  showMissionName,
  showExpenditures,
  loading,
  onDeletedStatusSelected,
  onLoadMore,
  isLoadingMore
}) {
  const { openWorkday } = useDayDrawer();
  const openMission = useMissionDrawer()[1];
  const adminStore = useAdminStore();

  const [selectedStatuses, setSelectedStatuses] = React.useState(
    DEFAULT_VISIBLE_MISSION_STATUSES
  );

  const handleStatusFilterChange = (newStatuses) => {
    if (
      onDeletedStatusSelected &&
      newStatuses.includes("deleted") &&
      !selectedStatuses.includes("deleted")
    ) {
      onDeletedStatusSelected();
    }
    setSelectedStatuses(newStatuses);
  };

  const { trackEvent } = useMatomo();

  const classes = useStyles();
  const thresholdsByUserId = adminStore.weeklyThresholdsByUserId || {};

  let periodLabel, periodFormatter;
  if (period === "day") {
    periodLabel = "Date";
    periodFormatter = textualPrettyFormatDay;
  } else if (period === "week") {
    periodLabel = "Semaine";
    periodFormatter = (ts) => textualPrettyFormatWeek(getStartOfWeek(ts));
  } else if (period === "month") {
    periodLabel = "Mois";
    periodFormatter = prettyFormatMonth;
  }
  const employeeCol = {
    label: "Salarié",
    baseWidth: 176,
    minWidth: 90,
    name: "workerName",
    sortable: true,
    align: "left",
    overflowTooltip: true
  };
  const infractionsCol = {
    label: "Infractions",
    baseWidth: 116,
    name: "infractions",
    minWidth: 100,
    format: formatInfractions,
    align: "center",
    flexGrow: 0
  };
  const dailyInfractionsCol = {
    label: "Infractions journalières",
    name: "dailyInfractions",
    minWidth: 120,
    format: formatDailyInfractions,
    align: "center"
  };
  const weeklyInfractionsCol = {
    label: "Infractions hebdomadaires",
    name: "weeklyInfractions",
    minWidth: 140,
    format: formatWeeklyInfractions,
    align: "center"
  };
  const workTimeCol = {
    label: "Travail",
    baseWidth: 125,
    name: "totalWork",
    sortable: true,
    format: formatTimer,
    align: "center",
    minWidth: 100,
    flexGrow: 0
  };
  const restTimeCol = {
    label: "Pause",
    baseWidth: 125,
    name: "rest",
    format: (time) => (time ? formatTimer(time, false) : '0min'),
    align: "center",
    minWidth: 90,
    flexGrow: 0
  };
  const amplitudeCol = {
    label: "Amplitude",
    baseWidth: 125,
    name: "service",
    format: (time) => (time ? formatTimer(time, false) : null),
    align: "center",
    minWidth: 90,
    flexGrow: 0
  };
  const renderValidateButton = (entry) => {
    if (entry.statusKey !== MISSION_STATUS.toValidateAdmin || !entry.user) {
      return null;
    }
    const mission = missionsById[Object.keys(entry.missionNames || {})[0]];
    if (!mission) {
      return null;
    }
    const userEntry = missionToValidationEntries(mission).find(
      (e) => e.user?.id === entry.user.id
    );
    if (!userEntry || !entryToBeValidatedByAdmin(userEntry, adminStore.userId)) {
      return null;
    }
    return <ValidateMissionButton mission={mission} user={entry.user} />;
  };
  const statusCol = {
    label: "Statut",
    baseWidth: 224,
    name: "statusKey",
    format: (statusKey, entry) => (
      <span
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%"
        }}
      >
        {formatStatus(statusKey, entry, openMission, openWorkday)}
        {renderValidateButton(entry)}
      </span>
    ),
    align: "left",
    minWidth: 210,
    flexGrow: 0,
    renderLabel: () => (
      <span
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span>Statut</span>
        <MissionStatusFilter
          selectedStatuses={selectedStatuses}
          onChange={handleStatusFilterChange}
        />
      </span>
    )
  };
  const expenditureCol = {
    label: "Frais",
    name: "expenditureAggs",
    format: (exps) => (exps ? formatExpendituresAsOneString(exps) : null),
    align: "left",
    minWidth: 200,
    overflowTooltip: true,
    className: classes.expenditures
  };
  const workedDaysCol = {
    label: "Jours travaillés",
    name: "workedDays",
    minWidth: 120
  };
  const missionNamesCol = {
    label: "Mission(s)",
    baseWidth: 176,
    minWidth: 90,
    name: "missionNames",
    format: (_, entry) => formatMissionNamesList(_, entry, openMission),
    align: "left",
    sortable: true,
    overflowTooltip: true
  };

  let columns = [];
  if (period === "day") {
    columns = [
      employeeCol,
      showMissionName && missionNamesCol,
      infractionsCol,
      workTimeCol,
      restTimeCol,
      amplitudeCol,
      statusCol
    ];
  } else {
    const withThreshold = period === "week";
    const restCol = {
      label: "Repos",
      name: "maxConsecutiveRest",
      align: "center",
      minWidth: 120,
      flexGrow: 0,
      format: (v) => v != null ? formatTimer(v, false) : null
    };
    const formatWithAlert = (key, formatter) => (v, row) => {
      if (v == null) return null;
      const userThresholds = getThresholds(
        thresholdsByUserId[row?.user?.id] || adminStore.weeklyThresholds
      );
      return ThresholdValue({
        value: v,
        formatted: formatter(v),
        thresholdKey: key,
        thresholds: userThresholds
      });
    };
    const withAlert = (col, key, formatter) => withThreshold
      ? { ...col, format: formatWithAlert(key, formatter) }
      : col;

    columns = [
      employeeCol,
      dailyInfractionsCol,
      weeklyInfractionsCol,
      withAlert(workTimeCol, "work", formatTimer),
      withAlert(restCol, "rest", (v) => formatTimer(v, false)),
      withAlert(workedDaysCol, "workedDays", (v) => v),
      showExpenditures && expenditureCol
    ];
  }

  columns = columns.filter(Boolean);

  const preFormattedWorkTimeEntries = preFormatWorkTimeEntries(
    workTimeEntries,
    missionsById,
    adminStore.userId,
    openMission,
    period
  );

  // Status filter only applies to the day view (the only view with a status column).
  const visibleWorkTimeEntries =
    period === "day"
      ? preFormattedWorkTimeEntries.filter((entry) => {
          if (!entry.statusKey) return true;
          const statusKey = STATUS_VALUE_TO_KEY[entry.statusKey];
          return !statusKey || selectedStatuses.includes(statusKey);
        })
      : preFormattedWorkTimeEntries;

  return (
    <>
      <AugmentedTable
        key={2}
        columns={columns}
        entries={visibleWorkTimeEntries}
        small
        virtualizedRowHeight={40}
        virtualizedHeaderHeight={48}
        defaultSortBy="periodStart"
        defaultSortType="desc"
        className={className}
        virtualized
        onRowClick={(entry) =>
          onRowClick(entry, trackEvent, openWorkday, openMission)
        }
        onRowsRendered={
          onLoadMore &&
          (({ stopIndex, totalCount }) => {
            if (stopIndex >= totalCount - LOAD_MORE_ROW_THRESHOLD) {
              onLoadMore();
            }
          })
        }
        groupByColumn={{
          label: periodLabel,
          name: "periodStart",
          sort: "desc",
          height: 60,
          format: periodFormatter,
          minWidth: period === "month" ? 120 : 80,
          overflowTooltip: true
        }}
        loading={loading}
      />

      {isLoadingMore && (
        <div className={classes.loadMoreIndicator}>
          <CircularProgress size="2rem" sx={{ color: fr.colors.decisions.artwork.major.blueFrance.default }} />
          <span>Chargement…</span>
        </div>
      )}
    </>
  );
}

InfractionsWaiting.propTypes = {
  tooltipTitle: PropTypes.string.isRequired
};

InfractionsNumber.propTypes = {
  nbAlerts: PropTypes.number
};

const missionStatsPropType = PropTypes.shape({
  breakDuration: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  service: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  totalWorkDuration: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
});

const missionPropType = PropTypes.shape({
  endTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  startTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  name: PropTypes.string,
  userStats: PropTypes.objectOf(missionStatsPropType)
});

const workTimeEntryPropType = PropTypes.shape({
  missionNames: PropTypes.objectOf(PropTypes.string),
  user: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired
  }).isRequired,
  periodStart: PropTypes.oneOfType([
    PropTypes.instanceOf(Date),
    PropTypes.number,
    PropTypes.string
  ]).isRequired,
  rest: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  service: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  totalWork: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  regulationComputations: PropTypes.shape({
    nbAlertsDailyAdmin: PropTypes.number
  })
});

WorkTimeTable.propTypes = {
  period: PropTypes.oneOf(["day", "week", "month"]).isRequired,
  workTimeEntries: PropTypes.arrayOf(workTimeEntryPropType).isRequired,
  missionsById: PropTypes.objectOf(missionPropType).isRequired,
  className: PropTypes.string,
  showMissionName: PropTypes.bool,
  showExpenditures: PropTypes.bool,
  loading: PropTypes.bool,
  onDeletedStatusSelected: PropTypes.func
};
