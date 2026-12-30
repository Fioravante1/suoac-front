"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { REFUND_STATUSES, refundsListOptions, type CongregationRefundSummary, type Refund } from "@/entities/refund";
import { queryKeys, useMutation, useQuery, useQueryClient } from "@/shared/api";
import { useAuthPermissions } from "@/shared/auth";
import { formatCurrency, formatDate, getTodayDateString, useServerError } from "@/shared/lib";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ModalNext } from "@/shared/ui/modal-next";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useToast } from "@/shared/ui/toast";

import { deleteRefundAction, registerRefundAction } from "../../api";
import { createRegisterRefundSchema, toCreateRefundPayload, type RegisterRefundFormValues } from "../../model";

import styles from "./congregation-refunds-modal.module.css";

type CongregationRefundsModalProps = Readonly<{
  eventId: string;
  congregation: CongregationRefundSummary | null;
  onClose: () => void;
}>;

export function CongregationRefundsModal({ eventId, congregation, onClose }: CongregationRefundsModalProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { isCircuitUser } = useAuthPermissions();
  const { serverError, clearServerError, showServerError } = useServerError();
  const [refundToDelete, setRefundToDelete] = useState<Refund | null>(null);

  const congregationId = congregation?.congregationId ?? "";
  const pendingAmountStr = congregation?.pendingAmount ?? "0.00";
  const isSettled = congregation?.status === REFUND_STATUSES.REFUNDED;
  const pendingValue = Number(pendingAmountStr);

  const schema = useMemo(() => createRegisterRefundSchema(pendingValue > 0 ? pendingValue : undefined), [pendingValue]);

  const refundsQuery = useQuery({
    ...refundsListOptions(eventId, congregationId || undefined),
    enabled: Boolean(congregation),
    throwOnError: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RegisterRefundFormValues>({
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: {
      amount: pendingValue > 0 ? pendingValue : 0,
      refundedAt: getTodayDateString(),
      observations: "",
    },
  });

  useEffect(() => {
    if (!congregationId) return;
    const nextPending = Number(pendingAmountStr);
    reset({
      amount: nextPending > 0 ? nextPending : 0,
      refundedAt: getTodayDateString(),
      observations: "",
    });
  }, [congregationId, pendingAmountStr, reset]);

  function handleClose() {
    clearServerError();
    setRefundToDelete(null);
    onClose();
  }

  function invalidateQueries() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.refunds.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  }

  const createMutation = useMutation({
    mutationFn: async (values: RegisterRefundFormValues) => {
      if (!congregation) throw new Error("Congregação inválida.");
      const result = await registerRefundAction(eventId, toCreateRefundPayload(congregation.congregationId, values));
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    onSuccess: (_data, variables) => {
      clearServerError();
      invalidateQueries();
      toast.success("Devolução registrada.");
      const remaining = Math.max(0, Number((pendingValue - variables.amount).toFixed(2)));
      reset({
        amount: remaining,
        refundedAt: getTodayDateString(),
        observations: "",
      });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : null;
      showServerError(message, "Não foi possível registrar a devolução.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (refundId: string) => {
      const result = await deleteRefundAction(refundId);
      if (!result.success) throw new Error(result.error);
    },
    onSuccess: () => {
      clearServerError();
      setRefundToDelete(null);
      invalidateQueries();
      toast.success("Devolução estornada.");
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Não foi possível estornar a devolução.";
      toast.error(message);
    },
  });

  const onSubmit = handleSubmit((values) => {
    clearServerError();
    createMutation.mutate(values);
  });

  return (
    <>
      <ModalNext
        open={Boolean(congregation)}
        onClose={handleClose}
        title={congregation?.congregationName ?? "Devoluções"}
        subtitle="Controle de devoluções do evento cancelado"
      >
        {congregation && (
          <div className={styles.body}>
            <div className={styles.summary}>
              <div className={styles.metric}>
                <span>Recebido</span>
                <strong>{formatCurrency(congregation.totalReceived)}</strong>
              </div>
              <div className={styles.metric}>
                <span>Devolvido</span>
                <strong data-tone="success">{formatCurrency(congregation.totalRefunded)}</strong>
              </div>
              <div className={styles.metric}>
                <span>Pendente</span>
                <strong data-tone={pendingValue > 0 ? "critical" : "success"}>
                  {formatCurrency(congregation.pendingAmount)}
                </strong>
              </div>
            </div>

            {isSettled ? (
              <p className={styles.settled}>Devolução desta congregação quitada integralmente.</p>
            ) : (
              <form className={styles.form} onSubmit={onSubmit} noValidate>
                <h3>Registrar devolução</h3>
                <div className={styles.row}>
                  <div className={styles.field}>
                    <label htmlFor="refund-amount">Valor (R$)</label>
                    <input
                      id="refund-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={congregation.pendingAmount}
                      aria-invalid={Boolean(errors.amount)}
                      aria-describedby={errors.amount ? "refund-amount-error" : undefined}
                      {...register("amount", { valueAsNumber: true })}
                    />
                    {errors.amount && (
                      <p id="refund-amount-error" className={styles.error}>
                        {errors.amount.message}
                      </p>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="refund-date">Data</label>
                    <input
                      id="refund-date"
                      type="date"
                      max={getTodayDateString()}
                      aria-invalid={Boolean(errors.refundedAt)}
                      aria-describedby={errors.refundedAt ? "refund-date-error" : undefined}
                      {...register("refundedAt")}
                    />
                    {errors.refundedAt && (
                      <p id="refund-date-error" className={styles.error}>
                        {errors.refundedAt.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="refund-observations">Observações (opcional)</label>
                  <textarea
                    id="refund-observations"
                    rows={2}
                    placeholder="Ex.: Pix enviado ao coordenador ou devolução parcial"
                    aria-invalid={Boolean(errors.observations)}
                    aria-describedby={errors.observations ? "refund-observations-error" : undefined}
                    {...register("observations")}
                  />
                  {errors.observations && (
                    <p id="refund-observations-error" className={styles.error}>
                      {errors.observations.message}
                    </p>
                  )}
                </div>

                {serverError && (
                  <p role="alert" className={styles.error}>
                    {serverError}
                  </p>
                )}

                <button type="submit" className={styles.submitButton} disabled={createMutation.isPending}>
                  {createMutation.isPending && <Spinner size="small" />}
                  <span>{createMutation.isPending ? "Registrando..." : "Registrar devolução"}</span>
                </button>
              </form>
            )}

            <div className={styles.history}>
              <h3>Histórico de lançamentos</h3>
              {refundsQuery.isPending && <Skeleton />}
              {refundsQuery.isError && (
                <p role="alert" className={styles.historyError}>
                  <span>Não foi possível carregar o histórico de devoluções.</span>
                  <button type="button" className={styles.retryButton} onClick={() => void refundsQuery.refetch()}>
                    Tentar de novo
                  </button>
                </p>
              )}
              {refundsQuery.isSuccess && refundsQuery.data.length === 0 && (
                <p className={styles.empty}>Nenhuma devolução registrada para esta congregação.</p>
              )}
              {refundsQuery.isSuccess && refundsQuery.data.length > 0 && (
                <ul className={styles.list}>
                  {refundsQuery.data.map((refund) => (
                    <li key={refund.id} className={styles.item}>
                      <div className={styles.itemInfo}>
                        <strong>
                          {formatCurrency(refund.amount)} · {formatDate(refund.refundedAt)}
                        </strong>
                        {refund.observations && <small>{refund.observations}</small>}
                      </div>
                      {isCircuitUser && (
                        <button
                          type="button"
                          className={styles.removeButton}
                          disabled={deleteMutation.isPending}
                          onClick={() => setRefundToDelete(refund)}
                          aria-label={`Estornar devolução de ${formatCurrency(refund.amount)}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Estornar</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {!isCircuitUser && refundsQuery.isSuccess && refundsQuery.data.length > 0 && (
                <p className={styles.empty}>Só o circuito pode estornar uma devolução.</p>
              )}
            </div>
          </div>
        )}
      </ModalNext>

      <ConfirmDialog
        open={Boolean(refundToDelete)}
        onClose={() => setRefundToDelete(null)}
        onConfirm={() => {
          if (refundToDelete) deleteMutation.mutate(refundToDelete.id);
        }}
        title="Estornar devolução"
        message={
          refundToDelete
            ? `Tem certeza que deseja estornar a devolução de ${formatCurrency(refundToDelete.amount)} registrada em ${formatDate(refundToDelete.refundedAt)}? O valor voltará para o saldo pendente da congregação.`
            : ""
        }
        confirmLabel="Estornar"
        loadingLabel="Estornando..."
        loading={deleteMutation.isPending}
        variant="destructive"
      />
    </>
  );
}
