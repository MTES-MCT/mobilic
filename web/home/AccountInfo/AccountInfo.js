import React from "react";
import {
  broadCastChannel,
  useStoreSyncedWithLocalStorage
} from "common/store/store";
import { makeStyles } from "@mui/styles";
import Container from "@mui/material/Container";
import { formatPersonName } from "common/utils/coworkers";
import { MobilicHeader } from "../../common/Header";
import { Section } from "../../common/Section";
import Grid from "@mui/material/Grid";
import { InfoItem } from "../InfoField";
import { useApi } from "common/utils/api";
import { useModals } from "common/utils/modals";
import { PaperContainer } from "../../common/PaperContainer";
import Typography from "@mui/material/Typography";
import { frenchFormatDateStringOrTimeStamp } from "common/utils/time";
import { EmploymentInfoCard } from "../../common/EmploymentInfoCard";
import { employmentSelector } from "common/store/selectors";
import AlertEmailNotActivated from "./AlertEmailNotActivated";
import { getTimezone, getTimezonePrettyName } from "common/utils/timezones";
import { OAuthTokenSection } from "./OAuthTokensSection";
import { TotpSetup } from "./TotpSetup";
import { currentUserId } from "common/utils/cookie";
import { UserControlSection } from "./UserControlSection";
import { usePageTitle } from "../../common/UsePageTitle";
import { parsePhoneNumber } from "libphonenumber-js";
import BecomeAdmin from "./BecomeAdmin";
import Notice from "../../common/Notice";
import { Main } from "../../common/semantics/Main";
import { GENDERS } from "common/utils/gender";
import {
  EMPLOYMENT_STATUS,
  getEmploymentsStatus,
  isExpiredTemporaryInvitation
} from "common/utils/employments";
import { Stack } from "@mui/material";
import { fr } from "@codegouvfr/react-dsfr";
import {
  CHANGE_EMAIL_MUTATION,
  CHANGE_NAME_MUTATION,
  CHANGE_PHONE_NUMBER_MUTATION,
  CHANGE_TIMEZONE_MUTATION
} from "common/utils/apiQueries/userInfo";

const useStyles = makeStyles((theme) => ({
  innerContainer: {
    paddingTop: theme.spacing(6),
    paddingBottom: theme.spacing(6)
  },
  pageTitle: {
    textAlign: "center",
    paddingTop: theme.spacing(4),
    paddingBottom: theme.spacing(4),
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
    [theme.breakpoints.up("md")]: {
      paddingBottom: 0
    }
  }
}));

function NoEmploymentAlert() {
  return (
    <Notice
      type="warning"
      description={
        <>
          Vous n'êtes rattaché(e) à aucune entreprise. Vous ne pouvez donc pas
          enregistrer de temps de travail. Rapprochez-vous de votre employeur du
          moment pour effectuer le rattachement.
          <span style={{ display: "block", marginTop: "1.5rem" }}>
            Si vous êtes gestionnaire, créez votre entreprise en cliquant sur le
            bouton ci-dessous.
          </span>
        </>
      }
      isNoMarginRight
      sx={{ marginTop: 2 }}
    />
  );
}

export default function Home() {
  usePageTitle("Mes Informations - Mobilic");
  const classes = useStyles();

  const store = useStoreSyncedWithLocalStorage();
  const api = useApi();
  const allEmployments = employmentSelector(store.state);
  const employments = allEmployments.filter(
    (e) => !isExpiredTemporaryInvitation(e)
  );
  const modals = useModals();

  const userInfo = store.userInfo();
  const isActive = userInfo.hasActivatedEmail;

  const displayPhoneNumber = React.useMemo(() => {
    if (!userInfo.phoneNumber) {
      return undefined;
    }
    const phoneNumber = parsePhoneNumber(userInfo.phoneNumber);
    return phoneNumber ? phoneNumber.formatNational() : undefined;
  }, [userInfo.phoneNumber]);

  const hasEmployment = React.useMemo(
    () => employments.length > 0,
    [employments]
  );

  const hasActiveEmployments = React.useMemo(
    () =>
      employments
        .map((employment) => getEmploymentsStatus(employment))
        .filter(
          (status) =>
            status !== EMPLOYMENT_STATUS.ceased &&
            status !== EMPLOYMENT_STATUS.ended
        ).length > 0,
    [employments]
  );

  return (
    <>
      <MobilicHeader />
      <Main
        maxWidth={false}
        sx={{
          flexGrow: 1,
          backgroundColor: fr.colors.decisions.background.alt.grey.default
        }}
      >
        <Container maxWidth="md" disableGutters>
          <Typography component="h1" variant="h2" className={classes.pageTitle}>
            Mes informations
          </Typography>
        </Container>
        <PaperContainer sx={{ "& > .MuiPaper-root": { boxShadow: "none" } }}>
          <Container
            className={`centered ${classes.innerContainer}`}
            maxWidth="sm"
          >
            <Stack direction="column" rowGap={4}>
              <Section title="Mon compte" component="h2">
                <Grid container wrap="wrap" spacing={4}>
                  <Grid item xs={12}>
                    <InfoItem
                      name="Identifiant"
                      value={userInfo.id}
                      info={
                        !hasEmployment
                          ? "Cet identifiant est à communiquer à votre employeur afin qu'il vous rattache à l'entreprise"
                          : ""
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                  <Grid item xs={12} zeroMinWidth>
                    <InfoItem
                      name="Nom"
                      value={formatPersonName(userInfo)}
                      action={() =>
                        modals.open("changeName", {
                          firstName: userInfo.firstName,
                          lastName: userInfo.lastName,
                          handleSubmit: async ({ firstName, lastName }) => {
                            if (
                              firstName !== userInfo.firstName ||
                              lastName !== userInfo.lastName
                            ) {
                              const apiResponse = await api.graphQlMutate(
                                CHANGE_NAME_MUTATION,
                                {
                                  userId: currentUserId(),
                                  newFirstName: firstName,
                                  newLastName: lastName
                                },
                                { context: { nonPublicApi: true } }
                              );
                              await store.setUserInfo({
                                ...store.userInfo(),
                                ...apiResponse.data.account.changeName
                              });
                              await broadCastChannel.postMessage("update");
                            }
                          }
                        })
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                  {userInfo.birthDate && (
                    <Grid item xs={12} zeroMinWidth>
                      <InfoItem
                        name="Date de naissance"
                        value={frenchFormatDateStringOrTimeStamp(
                          userInfo.birthDate
                        )}
                        uppercaseTitle={false}
                      />
                    </Grid>
                  )}
                  <Grid item xs={12} zeroMinWidth>
                    <InfoItem
                      data-testid="emailInfoItem"
                      name="Adresse email"
                      value={userInfo.email}
                      action={() =>
                        modals.open("changeEmail", {
                          handleSubmit: async (email) => {
                            const apiResponse = await api.graphQlMutate(
                              CHANGE_EMAIL_MUTATION,
                              { email },
                              { context: { nonPublicApi: true } }
                            );
                            await store.setUserInfo({
                              ...store.userInfo(),
                              ...apiResponse.data.account.changeEmail
                            });
                            await broadCastChannel.postMessage("update");
                          }
                        })
                      }
                      alertComponent={
                        isActive || !userInfo.email ? null : (
                          <AlertEmailNotActivated
                            email={userInfo.email}
                            data-testid="alertEmailNotActivated"
                          />
                        )
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                  <Grid item xs={12} zeroMinWidth>
                    <InfoItem
                      data-testid="genderInfoItem"
                      name="Sexe"
                      value={
                        GENDERS.find((g) => g.value === userInfo.gender)?.label
                      }
                      valuePlaceholder="Sexe non renseigné"
                      action={() =>
                        modals.open("changeGender", {
                          currentGender: userInfo.gender
                        })
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                  <Grid item xs={12} zeroMinWidth>
                    <InfoItem
                      data-testid="timezoneInfoItem"
                      name="Fuseau horaire"
                      value={getTimezonePrettyName(userInfo.timezoneName)}
                      action={() =>
                        modals.open("changeTimezone", {
                          defaultValue: getTimezone(userInfo.timezoneName),
                          handleSubmit: async (timezone) => {
                            const apiResponse = await api.graphQlMutate(
                              CHANGE_TIMEZONE_MUTATION,
                              { timezoneName: timezone.name },
                              { context: { nonPublicApi: true } }
                            );
                            await store.setUserInfo({
                              ...store.userInfo(),
                              timezoneName:
                                apiResponse.data.account.changeTimezone
                                  .timezoneName
                            });
                            await broadCastChannel.postMessage("update");
                          }
                        })
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                  <Grid item xs={12} zeroMinWidth>
                    <InfoItem
                      name="Numéro de téléphone"
                      value={displayPhoneNumber}
                      valuePlaceholder="Aucun numéro renseigné"
                      action={() =>
                        modals.open("changePhoneNumber", {
                          phoneNumber: userInfo.phoneNumber,
                          handleSubmit: async ({ newPhoneNumber }) => {
                            if (newPhoneNumber !== userInfo.phoneNumber) {
                              const apiResponse = await api.graphQlMutate(
                                CHANGE_PHONE_NUMBER_MUTATION,
                                {
                                  userId: currentUserId(),
                                  newPhoneNumber: newPhoneNumber
                                },
                                { context: { nonPublicApi: true } }
                              );
                              await store.setUserInfo({
                                ...store.userInfo(),
                                ...apiResponse.data.account.changePhoneNumber
                              });
                              await broadCastChannel.postMessage("update");
                            }
                          }
                        })
                      }
                      uppercaseTitle={false}
                    />
                  </Grid>
                </Grid>
              </Section>
              {isActive && (
                <>
                  <Section
                    component="h2"
                    title={
                      employments.length > 1
                        ? "Mes entreprises"
                        : "Mon entreprise"
                    }
                  >
                    {hasEmployment && (
                      <Grid container spacing={2} direction="column">
                        {employments.map((e) => (
                          <Grid item xs={12} key={e.id}>
                            <EmploymentInfoCard
                              employment={e}
                              key={e.id}
                              defaultOpen={
                                employments.length === 1 || !e.isAcknowledged
                              }
                            />
                          </Grid>
                        ))}
                      </Grid>
                    )}
                    {!hasActiveEmployments && <NoEmploymentAlert />}
                    <BecomeAdmin mt={2} hasEmployments={hasEmployment} />
                  </Section>
                  <TotpSetup />
                  <UserControlSection />
                  <OAuthTokenSection />
                </>
              )}
            </Stack>
          </Container>
        </PaperContainer>
      </Main>
    </>
  );
}
