import Badge from "@mui/material/Badge";
import React from "react";
import { makeStyles } from "@mui/styles";
import { fr } from "@codegouvfr/react-dsfr";

const useStyles = makeStyles(theme => ({
  customBadge: {
    right: theme.spacing(-16)
  },
  success: {
    backgroundColor: theme.palette.success.main
  },
  toValidate: {
    color: fr.colors.decisions.background.flat.yellowTournesol.default,
    backgroundColor:
      fr.colors.decisions.background.contrast.yellowTournesol.default,
    fontWeight: "bold"
  }
}));

const CUSTOM_COLORS = ["success", "toValidate"];

export function TextWithBadge({ children, tooltip, ...props }) {
  const classes = useStyles();
  const customColorClass = CUSTOM_COLORS.includes(props.color)
    ? classes[props.color]
    : "";

  return (
    <Badge
      {...props}
      color={props.color === "toValidate" ? "default" : props.color}
      title={tooltip}
      classes={{
        badge: `${classes.customBadge} ${customColorClass}`
      }}
    >
      {children}
    </Badge>
  );
}
