import React from "react";
import { useModals } from "common/utils/modals";
import WebinardsSvg from "common/assets/images/picto-community.svg";
import { useWebinars } from "../../../landing/useWebinars";

export function JoinWebinarsCard() {
  const modals = useModals();
  const { hasWebinars } = useWebinars();

  if (!hasWebinars) return null;

  return (
    <button
      type="button"
      onClick={() => modals.open("webinars", {})}
      style={{
        display: "block",
        border: "1px solid #dddddd",
        padding: 0,
        cursor: "pointer",
        width: "222px",
        backgroundColor: "transparent",
        textAlign: "left",
        font: "inherit"
      }}
    >
      <img
        alt=""
        src={WebinardsSvg}
        style={{
          display: "block",
          backgroundColor: "var(--background-alt-blue-france)",
          width: "100%"
        }}
        height={120}
      />
      <p
        className="
          fr-text--sm
          fr-icon-arrow-right-line
          fr-btn--icon-right
          fr-icon--xs
          webinar-card-cta
        "
        style={{
          margin: 0,
          padding: "16px",
          backgroundColor: "white",
          color: "var(--text-action-high-blue-france)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          whiteSpace: "nowrap",
          fontWeight: 500
        }}
      >
        S’inscrire à un webinaire
      </p>
    </button>
  );
}
