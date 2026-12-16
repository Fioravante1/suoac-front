"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import {
  TEAM_PERMISSIONS,
  congregationTeamOptions,
  promoteAssistantAction,
  promoteAssistantSchema,
  removeAssistantAction,
  resendAssistantInvitationAction,
  revokeAssistantInvitationAction,
  toPromoteAssistantPayload,
  type PromoteAssistantFormValues,
} from "@/features/manage-congregation-team";
import { queryKeys, useMutation, useQuery, useQueryClient } from "@/shared/api";
import { USER_ROLE_LABELS, redirectOnAuthError, useAuth, useAuthPermissions } from "@/shared/auth";
import { routes } from "@/shared/config";
import { formatInstantDate, formatPhone, getInitials, useServerError } from "@/shared/lib";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { PhoneFieldNext } from "@/shared/ui/phone-field-next";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useToast } from "@/shared/ui/toast";

import styles from "./team-page.module.css";

type ConfirmTarget = "remove-assistant" | "revoke-invitation" | null;

export function TeamPage() {
  const { user } = useAuth();
  const { isCongregationCoordinator } = useAuthPermissions();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { serverError, clearServerError, showServerError } = useServerError();
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);

  const congregationId = user?.congregationId ?? "";

  useEffect(() => {
    if (!isCongregationCoordinator) router.replace(routes.dashboard);
  }, [isCongregationCoordinator, router]);

  const teamQuery = useQuery({
    ...congregationTeamOptions(congregationId),
    enabled: isCongregationCoordinator && Boolean(congregationId),
    throwOnError: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PromoteAssistantFormValues>({
    mode: "onTouched",
    resolver: zodResolver(promoteAssistantSchema),
    defaultValues: { name: "", email: "", phone: "" },
  });

  function invalidateTeam() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.congregationTeam.all });
  }

  function handleActionError(error: unknown, fallback: string) {
    const message = error instanceof Error ? error.message : fallback;
    if (redirectOnAuthError(message)) return;
    setConfirmTarget(null);
    toast.error(message);
  }

  const promoteMutation = useMutation({
    mutationFn: async (values: PromoteAssistantFormValues) => {
      const result = await promoteAssistantAction(congregationId, toPromoteAssistantPayload(values));
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      clearServerError();
      reset({ name: "", email: "", phone: "" });
      invalidateTeam();
      toast.success("Convite de acesso enviado ao assistente.");
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : null;
      showServerError(message, "Não foi possível enviar o convite ao assistente.");
    },
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      const result = await resendAssistantInvitationAction(congregationId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      invalidateTeam();
      toast.success("Convite reenviado ao assistente.");
    },
    onError: (error) => {
      handleActionError(error, "Não foi possível reenviar o convite.");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async () => {
      const result = await revokeAssistantInvitationAction(congregationId);
      if (!result.success) throw new Error(result.error);
    },
    onSuccess: () => {
      setConfirmTarget(null);
      invalidateTeam();
      toast.success("Convite cancelado.");
    },
    onError: (error) => {
      handleActionError(error, "Não foi possível cancelar o convite.");
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      const result = await removeAssistantAction(congregationId);
      if (!result.success) throw new Error(result.error);
    },
    onSuccess: () => {
      setConfirmTarget(null);
      invalidateTeam();
      toast.success("Acesso do assistente removido.");
    },
    onError: (error) => {
      handleActionError(error, "Não foi possível remover o acesso do assistente.");
    },
  });

  if (!isCongregationCoordinator) return null;

  const team = teamQuery.data;
  const coordinator = team?.coordinator;
  const assistant = team?.assistant ?? null;
  const pendingInvitation = team?.pendingInvitation ?? null;
  const canPromote = !assistant && !pendingInvitation;
  const invitationBusy = resendMutation.isPending || revokeMutation.isPending;

  const onSubmit = handleSubmit((values) => {
    clearServerError();
    promoteMutation.mutate(values);
  });

  const confirmLoading = confirmTarget === "remove-assistant" ? removeMutation.isPending : revokeMutation.isPending;

  return (
    <section className={styles.page} aria-label="Equipe da congregação">
      <header className={styles.header}>
        <h1>Equipe da congregação</h1>
        {team && (
          <p>
            {team.congregation.name} · Cód. {team.congregation.code}
          </p>
        )}
      </header>

      {teamQuery.isError && (
        <div role="alert" className={styles.errorBox}>
          <span>Não foi possível carregar os dados da equipe.</span>
          <button type="button" className={styles.secondaryButton} onClick={() => void teamQuery.refetch()}>
            Tentar de novo
          </button>
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.column}>
          {teamQuery.isPending && (
            <>
              <Skeleton className={styles.skeleton} />
              <Skeleton className={styles.skeleton} />
            </>
          )}

          {coordinator && (
            <div className={styles.memberCard}>
              <span className={styles.avatar} data-tone="primary" aria-hidden="true">
                {getInitials(coordinator.name)}
              </span>
              <div className={styles.memberInfo}>
                <span className={styles.memberName}>
                  {coordinator.name} <span className={styles.youTag}>(você)</span>
                </span>
                <span className={styles.roleLabel} data-tone="primary">
                  {USER_ROLE_LABELS.CONGREGATION_COORDINATOR}
                </span>
                <span className={styles.memberMeta}>
                  {coordinator.email}
                  {coordinator.phone ? ` · ${formatPhone(coordinator.phone)}` : ""}
                </span>
              </div>
            </div>
          )}

          {assistant && (
            <div className={styles.memberCard}>
              <span className={styles.avatar} data-tone="info" aria-hidden="true">
                {getInitials(assistant.name)}
              </span>
              <div className={styles.memberInfo}>
                <span className={styles.memberName}>{assistant.name}</span>
                <span className={styles.roleLabel} data-tone="info">
                  {USER_ROLE_LABELS.CONGREGATION_ASSISTANT}
                </span>
                <span className={styles.memberMeta}>
                  {assistant.email}
                  {assistant.phone ? ` · ${formatPhone(assistant.phone)}` : ""}
                </span>
              </div>
              <button
                type="button"
                className={styles.dangerButton}
                disabled={removeMutation.isPending}
                onClick={() => setConfirmTarget("remove-assistant")}
              >
                Remover acesso
              </button>
            </div>
          )}

          {!assistant && pendingInvitation && (
            <div className={styles.memberCard}>
              <span className={styles.avatar} data-tone="attention" aria-hidden="true">
                {getInitials(pendingInvitation.name)}
              </span>
              <div className={styles.memberInfo}>
                <span className={styles.memberName}>{pendingInvitation.name}</span>
                <span className={styles.roleLabel} data-tone="attention">
                  Convite pendente · expira em {formatInstantDate(pendingInvitation.expiresAt)}
                </span>
                <span className={styles.memberMeta}>
                  {pendingInvitation.email}
                  {pendingInvitation.phone ? ` · ${formatPhone(pendingInvitation.phone)}` : ""}
                </span>
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={invitationBusy}
                  onClick={() => resendMutation.mutate()}
                >
                  {resendMutation.isPending && <Spinner size="small" />}
                  <span>Reenviar convite</span>
                </button>
                <button
                  type="button"
                  className={styles.dangerButton}
                  disabled={invitationBusy}
                  onClick={() => setConfirmTarget("revoke-invitation")}
                >
                  Cancelar convite
                </button>
              </div>
            </div>
          )}

          {team && canPromote && (
            <form className={styles.promoteCard} onSubmit={onSubmit} noValidate>
              <div className={styles.promoteHeading}>
                <h2>Promover um assistente</h2>
                <p>
                  Opcional. O assistente recebe um e-mail para criar a senha e passa a ajudar com a lista desta
                  congregação.
                </p>
              </div>

              <div className={styles.formGrid}>
                <div className={`${styles.field} ${styles.fieldFull}`}>
                  <label htmlFor="assistant-name">Nome</label>
                  <input
                    id="assistant-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Nome completo"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "assistant-name-error" : undefined}
                    {...register("name")}
                  />
                  {errors.name && (
                    <p id="assistant-name-error" className={styles.error}>
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="assistant-email">E-mail</label>
                  <input
                    id="assistant-email"
                    type="email"
                    autoComplete="email"
                    placeholder="nome@email.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "assistant-email-error" : undefined}
                    {...register("email")}
                  />
                  {errors.email && (
                    <p id="assistant-email-error" className={styles.error}>
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <PhoneFieldNext
                  id="assistant-phone"
                  label="Telefone (opcional)"
                  placeholder="(19) 90000-0000"
                  error={errors.phone?.message}
                  {...register("phone")}
                />
              </div>

              {serverError && (
                <p role="alert" className={styles.error}>
                  {serverError}
                </p>
              )}

              <button type="submit" className={styles.primaryButton} disabled={promoteMutation.isPending}>
                {promoteMutation.isPending && <Spinner size="small" />}
                <span>{promoteMutation.isPending ? "Enviando convite..." : "Promover a assistente"}</span>
              </button>
            </form>
          )}
        </div>

        <aside className={styles.permissionsCard} aria-label="Permissões da equipe">
          <div className={styles.permissionsHeader}>
            <span>Pode fazer</span>
            <span>Coord.</span>
            <span>Assist.</span>
          </div>
          {TEAM_PERMISSIONS.map((perm) => (
            <div className={styles.permissionRow} key={perm.label}>
              <span>{perm.label}</span>
              <span className={styles.permMark} data-allowed={perm.coordinator}>
                <span aria-hidden="true">{perm.coordinator ? "✓" : "–"}</span>
                <span className={styles.srOnly}>{perm.coordinator ? "Coordenador pode" : "Coordenador não pode"}</span>
              </span>
              <span className={styles.permMark} data-allowed={perm.assistant}>
                <span aria-hidden="true">{perm.assistant ? "✓" : "–"}</span>
                <span className={styles.srOnly}>{perm.assistant ? "Assistente pode" : "Assistente não pode"}</span>
              </span>
            </div>
          ))}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (confirmTarget === "remove-assistant") removeMutation.mutate();
          if (confirmTarget === "revoke-invitation") revokeMutation.mutate();
        }}
        title={confirmTarget === "remove-assistant" ? "Remover acesso do assistente" : "Cancelar convite"}
        message={
          confirmTarget === "remove-assistant"
            ? `Tem certeza que deseja remover o acesso de ${assistant?.name ?? "este assistente"}? A sessão ativa será encerrada imediatamente.`
            : `Tem certeza que deseja cancelar o convite enviado para ${pendingInvitation?.name ?? "este assistente"}? O link enviado por e-mail deixará de funcionar.`
        }
        confirmLabel={confirmTarget === "remove-assistant" ? "Remover acesso" : "Cancelar convite"}
        loadingLabel="Processando..."
        loading={confirmLoading}
        variant="destructive"
      />
    </section>
  );
}
