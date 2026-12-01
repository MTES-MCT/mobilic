import React from "react";
import Modal from "../../common/Modal";
import { WebinarList } from "../../landing/components/WebinarList";
import { useWebinars } from "../../landing/useWebinars";

export default function WebinarsModal({ open, handleClose, handleSubmit }) {
  const { webinars } = useWebinars();

  return (
    <Modal
      open={open}
      handleClose={handleClose}
      title="Prochains webinaires Mobilic"
      content={
        <>
          Inscrivez-vous à l’un de nos webinaires pour assister à une
          démonstration de l’usage de Mobilic et obtenir toutes les réponses à
          vos questions :
          <WebinarList webinars={webinars} />
        </>
      }
    />
  );
}
