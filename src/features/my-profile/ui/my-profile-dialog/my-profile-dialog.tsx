"use client";

import { type FormEvent, type RefObject, useEffect, useId, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Phone, ShieldCheck, UserRound } from "lucide-react";

import { formatCircuitDetails, formatCircuitName, ownCircuitOptions } from "@/entities/circuit";
import { congregationDetailOptions, formatCongregationScope } from "@/entities/congregation";
import { myProfileOptions, type UserProfile } from "@/entities/user";
import { queryKeys, useQuery, useQueryClient } from "@/shared/api";
import { USER_ROLE_LABELS, useAuth, useAuthPermissions } from "@/shared/auth";
import { getInitials, phoneDigits, useServerError } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";
import { PhoneFieldNext } from "@/shared/ui/phone-field-next";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { TextFieldNext } from "@/shared/ui/text-field-next";
import { useToast } from "@/shared/ui/toast";

import { updateMyProfileAction, type UpdateMyProfileInput } from "../../api/update-my-profile-action";
import {
  hasProfileChanges,
  myProfileSchema,
  toProfileFormValues,
  type MyProfileFormValues,
} from "../../model/my-profile-schema";

import styles from "./my-profile-dialog.module.css";

const SAVE_ERROR_FALLBACK =
  "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.";

type MyProfileDialogProps = Readonly<{
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Conteúdo do modal Meu perfil (SUC-96 / SUC-124): nome e celular editáveis, e-mail e
 * circuito/congregação só leitura. Montado apenas enquanto o modal está aberto, de modo que
 * cancelar ou fechar descarta o rascunho automaticamente.
 */
export function MyProfileDialog({ onClose, returnFocusRef }: MyProfileDialogProps) {
  const { user } = useAuth();
  const { isCircuitUser, userCongregationId } = useAuthPermissions();
  const queryClient = useQueryClient();
  const toast = useToast();
  const formId = useId();
  const saveError = useServerError();

  const profileQuery = useQuery(myProfileOptions(user?.id ?? ""));
  const circuitQuery = useQuery(ownCircuitOptions(user?.circuitId ?? ""));
  const congregationQuery = useQuery({
    ...congregationDetailOptions(userCongregationId ?? ""),
    enabled: !isCircuitUser && Boolean(userCongregationId),
    throwOnError: false,
  });

  const profile = profileQuery.data;
  const profileKey = profile ? `${profile.name}\0${profile.phone ?? ""}` : null;
  const lastProfileKeyRef = useRef<string | null>(profileKey);

  const form = useForm<MyProfileFormValues>({
    resolver: zodResolver(myProfileSchema),
    mode: "onChange",
    defaultValues: profile ? toProfileFormValues(profile) : { name: user?.name ?? "", phone: "" },
  });

  const {
    control,
    register,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = form;

  useEffect(() => {
    if (!profile || profileKey === lastProfileKeyRef.current) return;

    // Mantém o formulário alinhado com o servidor (1ª carga ou refetch de cache stale) sem apagar o que o usuário já editou.
    if (isDirty) return;

    lastProfileKeyRef.current = profileKey;
    reset(toProfileFormValues(profile));
  }, [isDirty, profile, profileKey, reset]);

  const draftName = useWatch({ control, name: "name" }) ?? "";
  const draftPhone = useWatch({ control, name: "phone" }) ?? "";

  if (!user) return null;

  const isLoading = !profile && profileQuery.isLoading;
  const isLoadError = !profile && profileQuery.isError;
  const isReady = Boolean(profile);
  const savedName = profile?.name ?? user.name;
  const hasChanges = profile ? hasProfileChanges({ name: draftName, phone: draftPhone }, profile) : false;
  const isSaveDisabled = isSubmitting || isLoading || isLoadError || !hasChanges;

  const isScopeLoading = circuitQuery.isLoading || (!isCircuitUser && congregationQuery.isLoading);
  const isScopeFailed =
    !isScopeLoading &&
    ((circuitQuery.isError && !circuitQuery.data) ||
      (!isCircuitUser && congregationQuery.isError && !congregationQuery.data));
  const hasScope = Boolean(circuitQuery.data && (isCircuitUser || congregationQuery.data));
  const scopeLabel = isCircuitUser ? "Circuito" : "Congregação";
  const scopeErrorTarget = isCircuitUser ? "o circuito" : "a congregação";

  function handleClose() {
    if (isSubmitting) return;

    onClose();
  }

  function invalidateProfileQueries(saved: UserProfile) {
    queryClient.setQueryData(queryKeys.users.me(saved.id), saved);
    void queryClient.invalidateQueries({ queryKey: queryKeys.circuits.own(saved.circuitId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.congregationTeam.all });
  }

  const submit = form.handleSubmit(async (values) => {
    if (!profile) return;

    saveError.clearServerError();

    const payload: UpdateMyProfileInput = {};
    if (values.name.trim() !== profile.name.trim()) payload.name = values.name;
    if (phoneDigits(values.phone) !== (profile.phone ?? "")) payload.phone = values.phone;

    const result = await updateMyProfileAction(payload);

    if (result.ok) {
      invalidateProfileQueries(result.profile);
      toast.success("Perfil atualizado.");
      onClose();
      return;
    }

    if (result.fields && result.fields.length > 0) {
      for (const issue of result.fields) {
        setError(issue.field, { type: "server", message: issue.message });
      }
      setFocus(result.fields[0].field);
      return;
    }

    saveError.showServerError(result.error, SAVE_ERROR_FALLBACK);
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (isSubmitting) {
      event.preventDefault();
      return;
    }

    void submit(event);
  }

  function handleRetryScope() {
    void circuitQuery.refetch();
    if (!isCircuitUser) void congregationQuery.refetch();
  }

  return (
    <ModalNext
      open
      onClose={handleClose}
      title="Meu perfil"
      subtitle="Seus dados no SUOAC"
      icon={<UserRound size={20} strokeWidth={1.8} />}
      variant="wide"
      className={styles.modal}
      returnFocusRef={returnFocusRef}
      footer={
        <div className={styles.footer}>
          <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={isSaveDisabled} aria-busy={isSubmitting}>
            {isSubmitting && <Spinner size="small" />}
            {isSubmitting && "Salvando…"}
            {!isSubmitting && (
              <>
                <span className={styles.saveLabelLong}>Salvar alterações</span>
                <span className={styles.saveLabelShort}>Salvar</span>
              </>
            )}
          </Button>
        </div>
      }
    >
      <div className={styles.content}>
        {saveError.serverError && (
          <div role="alert" className={styles.errorBanner}>
            <span className={styles.errorIcon} aria-hidden="true">
              <AlertCircle size={18} strokeWidth={2} />
            </span>
            <span>{saveError.serverError}</span>
          </div>
        )}

        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {getInitials(savedName)}
          </span>
          <div className={styles.identityText}>
            <span className={styles.savedName}>{savedName}</span>
            <span className={styles.roleBadge}>
              <span className={styles.roleIcon} aria-hidden="true">
                <ShieldCheck size={14} strokeWidth={2} />
              </span>
              {USER_ROLE_LABELS[user.role]}
            </span>
          </div>
        </div>

        {isLoading && (
          <div role="status" aria-label="Carregando seus dados" className={styles.skeletonGroup}>
            <div className={styles.skeletonField}>
              <Skeleton width="48px" height="14px" />
              <Skeleton width="100%" height="48px" />
            </div>
            <div className={styles.skeletonField}>
              <Skeleton width="56px" height="14px" />
              <Skeleton width="100%" height="48px" />
            </div>
            <Skeleton width="100%" height="142px" />
          </div>
        )}

        {isLoadError && (
          <div role="alert" className={styles.loadError}>
            <div className={styles.loadErrorHeader}>
              <span className={styles.errorIcon} aria-hidden="true">
                <AlertCircle size={18} strokeWidth={2} />
              </span>
              <span>Não foi possível carregar seus dados. Verifique sua conexão e tente novamente.</span>
            </div>
            <Button variant="secondary" onClick={() => void profileQuery.refetch()} disabled={profileQuery.isFetching}>
              Tentar de novo
            </Button>
          </div>
        )}

        {isReady && profile && (
          <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.fields}>
              <TextFieldNext
                label="Nome"
                autoComplete="name"
                icon={<UserRound size={18} strokeWidth={1.8} />}
                error={errors.name?.message}
                disabled={isSubmitting}
                {...register("name", { onChange: () => saveError.clearServerError() })}
              />

              <PhoneFieldNext
                label="Celular (opcional)"
                icon={<Phone size={18} strokeWidth={1.8} />}
                error={errors.phone?.message}
                disabled={isSubmitting}
                {...register("phone", { onChange: () => saveError.clearServerError() })}
              />
              <p className={styles.phonePrivacy}>
                Só você e os responsáveis pelo arranjo no circuito veem este número.
              </p>
            </div>

            <div className={styles.readonlyCard}>
              <div className={styles.readonlyRow}>
                <span className={styles.readonlyLabel}>E-mail de login</span>
                <span className={styles.readonlyValue}>{profile.email}</span>
                <span className={styles.readonlyDetail}>É com ele que você entra no SUOAC. Não muda por aqui.</span>
              </div>

              <div className={styles.readonlyRow}>
                <span className={styles.readonlyLabel}>{scopeLabel}</span>

                {hasScope && circuitQuery.data && (
                  <>
                    <span className={styles.readonlyValue}>
                      {!isCircuitUser && congregationQuery.data
                        ? formatCongregationScope(congregationQuery.data)
                        : formatCircuitName(circuitQuery.data)}
                    </span>
                    <span className={styles.readonlyDetail}>
                      {isCircuitUser ? formatCircuitDetails(circuitQuery.data) : formatCircuitName(circuitQuery.data)}
                    </span>
                  </>
                )}

                {isScopeLoading && (
                  <span className={styles.scopeLoading} role="status" aria-label={`Carregando ${scopeErrorTarget}`}>
                    <Skeleton width="60%" height="16px" />
                    <Skeleton width="45%" height="14px" />
                  </span>
                )}

                {isScopeFailed && (
                  <>
                    <span className={styles.readonlyDetail}>Não foi possível carregar {scopeErrorTarget}.</span>
                    <button
                      type="button"
                      className={styles.scopeRetry}
                      onClick={handleRetryScope}
                      disabled={circuitQuery.isFetching || congregationQuery.isFetching}
                    >
                      Tentar de novo
                    </button>
                  </>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </ModalNext>
  );
}
