"use client";

import { useState, type FormEvent, type RefObject } from "react";
import { X } from "lucide-react";

import {
  EVENT_DAY_STATUSES,
  EVENT_STATUS_LABELS,
  EVENT_TYPES,
  EVENT_UPDATE_FIELDS,
  type Event,
  type EventUpdateField,
} from "@/entities/event";
import { useAuthPermissions } from "@/shared/auth";
import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";
import { Spinner } from "@/shared/ui/spinner";
import { TextFieldNext } from "@/shared/ui/text-field-next";

import {
  FIELD_LOCK_HINTS,
  buildEventFormPreview,
  getFieldLock,
  getMaxEventDays,
  getRiskZoneKind,
  useEventForm,
} from "../../model";
import { EventConfirmDialog } from "../event-confirm-dialog";
import { EventDaysField } from "../event-days-field";
import { EventOptionsField } from "../event-options-field";
import { EventPreviewPanel } from "../event-preview-panel";
import { EventRiskZone } from "../event-risk-zone";
import { EventTypeSwitch } from "../event-type-switch";

import styles from "./event-form-content.module.css";

/** O que a confirmação aberta está pedindo. `cancel-day` guarda a linha do dia. */
type PendingConfirm =
  | { kind: "discard" }
  | { kind: "delete" }
  | { kind: "cancel-event" }
  | { kind: "cancel-day"; index: number };

type EventFormContentProps = Readonly<{
  event: Event | null;
  onClose: () => void;
  onSaved: (event: Event) => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

export function EventFormContent({ event, onClose, onSaved, returnFocusRef }: EventFormContentProps) {
  const { userCircuitId, isCircuitCoordinator } = useAuthPermissions();
  const controller = useEventForm({
    event,
    circuitId: userCircuitId,
    isCoordinator: isCircuitCoordinator,
    onSaved,
    onFinished: onClose,
  });
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);

  const { form, access, currentEvent, values, errors, isSubmitting, pendingIntent, isRiskPending } = controller;
  const { register } = form;
  const isEdit = access.mode === "edit";
  const isBusy = isSubmitting || isRiskPending;
  const preview = buildEventFormPreview(
    { ...values, congregationIds: controller.activeSelectedCongregationIds },
    controller.congregations.length,
  );
  const pickerSubtitle = values.title.trim() || currentEvent?.title || undefined;
  const daysError = errors.root?.days?.message ?? errors.days?.root?.message ?? errors.days?.message;
  const title = isEdit ? "Editar evento" : "Novo evento";
  const subtitle = currentEvent
    ? `${currentEvent.title} · ${EVENT_STATUS_LABELS[currentEvent.status]}`
    : "Defina os dados do evento e confira a prévia antes de publicar.";
  const isCreateDraftPending = pendingIntent === "draft";
  const isPublishPending = pendingIntent === "publish";
  const isSavePending = pendingIntent === "save";
  const riskKind = getRiskZoneKind(access);
  // A assembleia corta os dias para um: com mais dias preenchidos, as setas não passam por ela.
  const skippedTypes = values.days.length > getMaxEventDays(EVENT_TYPES.ASSEMBLY) ? [EVENT_TYPES.ASSEMBLY] : [];

  function lockOf(field: EventUpdateField) {
    return getFieldLock(access, field);
  }

  function hintOf(field: EventUpdateField): string | undefined {
    const lock = lockOf(field);

    return lock ? FIELD_LOCK_HINTS[lock] : undefined;
  }

  function requestClose() {
    if (isBusy) return;

    if (controller.hasUnsavedChanges) {
      setConfirm({ kind: "discard" });
      return;
    }

    onClose();
  }

  function closeConfirm() {
    controller.clearDialogError();
    setConfirm(null);
  }

  async function confirmRisk() {
    if (!confirm) return;

    const done = await runConfirm(confirm);

    if (done) closeConfirm();
  }

  function runConfirm(pending: PendingConfirm): Promise<boolean> {
    if (pending.kind === "discard") {
      onClose();
      return Promise.resolve(true);
    }

    if (pending.kind === "delete") return controller.deleteDraft();
    if (pending.kind === "cancel-event") return controller.cancelEvent();

    return controller.cancelDay(pending.index);
  }

  function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    void controller.submit(isEdit ? "save" : "draft");
  }

  const isLastActiveDayPending = values.days.filter((day) => day.status === EVENT_DAY_STATUSES.ACTIVE).length === 1;

  return (
    <ModalNext
      open
      onClose={requestClose}
      title={title}
      variant="wide"
      chrome="none"
      className={styles.modal}
      returnFocusRef={returnFocusRef}
    >
      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <div className={styles.main}>
          <header className={styles.header}>
            <div className={styles.headings}>
              <h2 className={styles.title}>{title}</h2>
              <p className={styles.subtitle}>{subtitle}</p>
            </div>
            <button type="button" className={styles.close} aria-label="Fechar" onClick={requestClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </header>

          {controller.rootError && (
            <div className={styles.banner} role="alert">
              {controller.rootError}
            </div>
          )}

          <fieldset className={styles.group} disabled={isBusy}>
            <EventTypeSwitch
              value={values.type}
              onChange={controller.changeType}
              disabled={isEdit}
              skippedByKeyboard={skippedTypes}
              error={errors.type?.message}
            />

            <div className={styles.pair}>
              <TextFieldNext
                label="Nome do evento"
                placeholder="Ex.: Assembleia de Circuito 2026"
                autoComplete="off"
                disabled={lockOf(EVENT_UPDATE_FIELDS.TITLE) !== null}
                hint={hintOf(EVENT_UPDATE_FIELDS.TITLE)}
                error={errors.title?.message}
                {...register("title")}
              />
              <TextFieldNext
                label="Local"
                placeholder="Ex.: Salão de Assembleias"
                autoComplete="off"
                disabled={lockOf(EVENT_UPDATE_FIELDS.VENUE) !== null}
                hint={hintOf(EVENT_UPDATE_FIELDS.VENUE)}
                error={errors.venue?.message}
                {...register("venue")}
              />
            </div>
          </fieldset>

          <EventDaysField
            days={values.days}
            type={values.type}
            access={access}
            register={register}
            errors={errors}
            listError={daysError}
            isDisabled={isBusy}
            onAdd={controller.addDay}
            onRemove={controller.removeDay}
            onCancelDay={(index) => setConfirm({ kind: "cancel-day", index })}
          />

          <fieldset className={styles.group} disabled={isBusy}>
            <div className={styles.money}>
              <TextFieldNext
                label="Valor por dia (R$)"
                inputMode="decimal"
                placeholder="40"
                autoComplete="off"
                disabled={lockOf(EVENT_UPDATE_FIELDS.TICKET_PRICE) !== null}
                hint={hintOf(EVENT_UPDATE_FIELDS.TICKET_PRICE)}
                error={errors.ticketPrice?.message}
                {...register("ticketPrice")}
              />
              <TextFieldNext
                label="Inscrições até"
                type="date"
                disabled={lockOf(EVENT_UPDATE_FIELDS.REGISTRATION_DEADLINE) !== null}
                hint={hintOf(EVENT_UPDATE_FIELDS.REGISTRATION_DEADLINE)}
                error={errors.registrationDeadline?.message}
                {...register("registrationDeadline")}
              />
              <TextFieldNext
                label="Pagamento até"
                type="date"
                disabled={lockOf(EVENT_UPDATE_FIELDS.PAYMENT_DEADLINE) !== null}
                hint={hintOf(EVENT_UPDATE_FIELDS.PAYMENT_DEADLINE)}
                error={errors.paymentDeadline?.message}
                {...register("paymentDeadline")}
              />
            </div>

            <div className={styles.textareaField}>
              <label className={styles.textareaLabel} htmlFor="event-form-observations">
                Observações (opcional)
              </label>
              <textarea
                id="event-form-observations"
                className={styles.textarea}
                rows={3}
                placeholder="Informações úteis sobre o evento"
                disabled={lockOf(EVENT_UPDATE_FIELDS.OBSERVATIONS) !== null}
                aria-invalid={errors.observations ? true : undefined}
                aria-describedby={errors.observations ? "event-form-observations-error" : undefined}
                {...register("observations")}
              />
              {errors.observations?.message && (
                <span id="event-form-observations-error" className={styles.fieldError} role="alert">
                  {errors.observations.message}
                </span>
              )}
            </div>
          </fieldset>

          <EventOptionsField
            allCongregations={values.allCongregations}
            congregations={controller.congregations}
            selectedCongregationIds={controller.activeSelectedCongregationIds}
            enrolledByCongregation={controller.enrolledByCongregation}
            eventTitle={pickerSubtitle}
            isCongregationsLoading={controller.isCongregationsLoading}
            isCongregationsError={controller.isCongregationsError}
            onRetryCongregations={controller.retryCongregations}
            onToggleAllCongregations={controller.toggleAllCongregations}
            onChangeCongregationIds={controller.setCongregationIds}
            isCongregationsLocked={lockOf(EVENT_UPDATE_FIELDS.CONGREGATION_IDS) !== null}
            congregationsLockHint={hintOf(EVENT_UPDATE_FIELDS.CONGREGATION_IDS)}
            isBusy={isBusy}
            congregationsError={errors.congregationIds?.message}
          />

          {riskKind && (
            <EventRiskZone
              kind={riskKind}
              disabled={isBusy}
              onAct={() => setConfirm({ kind: riskKind === "delete" ? "delete" : "cancel-event" })}
            />
          )}
        </div>

        <div className={styles.preview}>
          <EventPreviewPanel preview={preview} />
        </div>

        <div className={styles.actions}>
          {isEdit && (
            <Button type="button" variant="secondary" onClick={requestClose} disabled={isBusy}>
              Descartar
            </Button>
          )}
          {isEdit && (
            <Button
              type="button"
              onClick={() => void controller.submit("save")}
              disabled={isBusy}
              aria-busy={isSavePending}
            >
              {isSavePending && <Spinner size="small" />}
              {isSavePending ? "Salvando…" : "Salvar alterações"}
            </Button>
          )}
          {!isEdit && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => void controller.submit("draft")}
              disabled={isBusy}
              aria-busy={isCreateDraftPending}
            >
              {isCreateDraftPending && <Spinner size="small" />}
              {isCreateDraftPending ? "Salvando…" : "Salvar rascunho"}
            </Button>
          )}
          {!isEdit && (
            <Button
              type="button"
              onClick={() => void controller.submit("publish")}
              disabled={isBusy}
              aria-busy={isPublishPending}
            >
              {isPublishPending && <Spinner size="small" />}
              {isPublishPending ? "Publicando…" : "Publicar e abrir inscrições"}
            </Button>
          )}
        </div>
      </form>

      <EventConfirmDialog
        open={confirm?.kind === "discard"}
        title="Descartar alterações?"
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        onConfirm={() => void confirmRisk()}
        onClose={closeConfirm}
      >
        <p>O que você preencheu ainda não foi salvo e será perdido.</p>
      </EventConfirmDialog>

      <EventConfirmDialog
        open={confirm?.kind === "delete"}
        title="Excluir rascunho?"
        confirmLabel="Excluir rascunho"
        pendingLabel="Excluindo…"
        isPending={isRiskPending}
        error={controller.dialogError}
        onConfirm={() => void confirmRisk()}
        onClose={closeConfirm}
      >
        <p>
          O rascunho &ldquo;{currentEvent?.title}&rdquo; e os dias dele serão apagados. Essa ação não pode ser desfeita.
        </p>
      </EventConfirmDialog>

      <EventConfirmDialog
        open={confirm?.kind === "cancel-event"}
        title="Cancelar evento?"
        confirmLabel="Cancelar evento"
        pendingLabel="Cancelando…"
        isPending={isRiskPending}
        error={controller.dialogError}
        onConfirm={() => void confirmRisk()}
        onClose={closeConfirm}
      >
        <p>
          Todos os dias de &ldquo;{currentEvent?.title}&rdquo; serão cancelados e as inscrições serão encerradas. Essa
          ação não pode ser desfeita.
        </p>
      </EventConfirmDialog>

      <EventConfirmDialog
        open={confirm?.kind === "cancel-day"}
        title="Cancelar dia?"
        confirmLabel="Cancelar dia"
        pendingLabel="Cancelando…"
        isPending={isRiskPending}
        error={controller.dialogError}
        onConfirm={() => void confirmRisk()}
        onClose={closeConfirm}
      >
        {isLastActiveDayPending && (
          <p>Este é o último dia ativo: o evento também será cancelado. Essa ação não pode ser desfeita.</p>
        )}
        {!isLastActiveDayPending && <p>O dia será cancelado. Essa ação não pode ser desfeita.</p>}
      </EventConfirmDialog>
    </ModalNext>
  );
}
