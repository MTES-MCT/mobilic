import React from "react";
import Typography from "@mui/material/Typography";
import { WebinarList } from "../components/WebinarList";
import { OuterContainer } from "../components/OuterContainer";
import { InnerContainer } from "../components/InnerContainer";
import { Stack } from "@mui/material";
import { useWebinars } from "../useWebinars";

export function WebinarListSection() {
  const { webinars, hasWebinars } = useWebinars();

  if (!hasWebinars) return null;

  return (
    <OuterContainer id="webinaires" style={{ scrollMarginTop: "100px" }}>
      <InnerContainer>
        <Stack direction="column" rowGap={2}>
          <Typography variant="h3" component="h2">
            Découvrez Mobilic lors d’un webinaire
          </Typography>
          <Typography>
            Inscrivez-vous à l’un de nos webinaires pour assister à une
            démonstration de l’usage de Mobilic et obtenir toutes les réponses à
            vos questions :
          </Typography>
          <WebinarList webinars={webinars} />
        </Stack>
      </InnerContainer>
    </OuterContainer>
  );
}
