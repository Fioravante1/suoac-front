"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  Clock,
  DollarSign,
  FileText,
  MapPin,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";

import { useMutation, useQuery, useQueryClient, queryKeys } from "@/shared/api";
import { USER_ROLES, redirectOnAuthError, useAuthPermissions } from "@/shared/auth";
import { routes } from "@/shared/config";
import { formatCurrency, formatDate, formatWeekday, useModal } from "@/shared/lib";
import { ActionMenu, type ActionMenuItem } from "@/shared/ui/action-menu";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ErrorState } from "@/shared/ui/error-state";
import { InfoCard, type InfoCardItem } from "@/shared/ui/info-card";
import { useToast } from "@/shared/ui/toast";
import { EventDetailSkeleton } from "./event-detail-skeleton";

import {
  EVENT_DAY_STATUS_BADGE_VARIANTS,
  EVENT_DAY_STATUS_LABELS,
  EVENT_STATUS_BADGE_VARIANTS,
  EVENT_STATUS_LABELS,
  EVENT_STATUSES,
  EVENT_TYPE_LABELS,
  canCancelEventDay,
  canCancelEventStatus,
  canDeleteEventStatus,
  canUpdateEventDayTimes,
  canUpdateEventStatus,
  isLastActiveDayInEvent,
  formatEventCityState,
  formatEventDeadline,
  type Event,
  type EventDayInEvent,
} from "@/entities/event";
import { eventDetailOptions } from "@/entities/event/api";
import { cancelEventAction } from "@/features/event/cancel-event";
import { cancelEventDayAction } from "@/features/cancel-event-day";
import { deleteEventAction } from "@/features/event/delete-event";
import { publishEventAction } from "@/features/event/publish-event";
import { UpdateEventFormModal, type UpdateEventFormValues } from "@/features/event/update-event";
import { updateEventAction } from "@/features/event/update-event/api";
import { UpdateEventDayFormModal, type UpdateEventDayFormValues } from "@/features/update-event-day";
import { updateEventDayAction } from "@/features/update-event-day/api";
import { EventEnrollmentsSection } from "@/widgets/event-enrollments";

import styles from "./event-detail-page.module.css";

interface EventDetailPageProps {
  eventId: string;
}

export function EventDetailPage({ eventId }: EventDetailPageProps) {
  const { userRole, userCongregationId, isCircuitUser, isCircuitCoordinator } = useAuthPermissions();

  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateModal = useModal<Event>();
  const publishModal = useModal<Event>();
  const deleteModal = useModal<Event>();
  const updateDayModal = useModal<EventDayInEvent>();
  const cancelDayModal = useModal<EventDayInEvent>();
  const cancelEventModal = useModal<Event>();

  const canManage = isCircuitUser;

  // `throwOnError: false`: o `ErrorState` da página precisa aparecer no lugar do erro genérico do layout,
  // senão ele nunca renderiza e o evento que a API nega a este papel (rascunho, outro circuito) derruba a tela.
  const {
    data: event,
    isError,
    isLoading,
    refetch,
  } = useQuery({ ...eventDetailOptions(eventId), throwOnError: false });

  const publishMutation = useMutation({
    mutationFn: (id: string) => publishEventAction(id),
    onSuccess: (result) => {
      if (!result.success) {
        if (redirectOnAuthError(result)) return;

        toast.error(result.error);
        return;
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      // O painel mostra o evento e o status dele.
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      publishModal.close();
      toast.success("Evento publicado.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ ev, values }: { ev: Event; values: UpdateEventFormValues }) => updateEventAction(ev, values),
    onSuccess: (result) => {
      if (!result.success) return;

      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      // Prazo e congregações participantes entram nas pendências do painel.
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      updateModal.close();
      toast.success("Evento atualizado.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEventAction(id),
    onSuccess: (result, id) => {
      if (!result.success) {
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => deleteMutation.mutate(id) },
        });
        return;
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      // O painel mostra o evento e o status dele.
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      toast.success("Evento excluído.");
      router.push(routes.events);
    },
  });

  const updateDayMutation = useMutation({
    mutationFn: ({ day, values }: { day: EventDayInEvent; values: UpdateEventDayFormValues }) =>
      updateEventDayAction(day.id, event!.status, day.status, values, {
        departureTime: day.departureTime,
        returnTime: day.returnTime,
      }),
  });

  const cancelDayMutation = useMutation({
    mutationFn: (dayId: string) => cancelEventDayAction(dayId),
    onSuccess: (result, dayId) => {
      if (!result.success) {
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => cancelDayMutation.mutate(dayId) },
        });
        return;
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.eventDays.all });
      // Cancelar o dia libera as poltronas dele.
      queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      cancelDayModal.close();
      toast.success("Dia cancelado.");
    },
  });

  const cancelEventMutation = useMutation({
    mutationFn: (id: string) => cancelEventAction(id),
    onSuccess: (result, id) => {
      if (!result.success) {
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => cancelEventMutation.mutate(id) },
        });
        return;
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      // Cancelar o evento libera as poltronas de todos os dias.
      queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      cancelEventModal.close();
      toast.success("Evento cancelado.");
    },
  });

  async function handleUpdateEvent(ev: Event, values: UpdateEventFormValues) {
    return updateMutation.mutateAsync({ ev, values });
  }

  async function handleUpdateDay(day: EventDayInEvent, values: UpdateEventDayFormValues) {
    const result = await updateDayMutation.mutateAsync({ day, values });

    if (result.success) {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.eventDays.all });
      // A ocupação mostra a saída e o retorno do dia.
      queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
      toast.success("Horários atualizados.");
    }

    return result;
  }

  function handleConfirmPublish() {
    if (!publishModal.item) return;

    publishMutation.mutate(publishModal.item.id);
  }

  function handleConfirmDelete() {
    if (!deleteModal.item) return;

    deleteMutation.mutate(deleteModal.item.id);
  }

  function handleConfirmCancelDay() {
    if (!cancelDayModal.item) return;

    cancelDayMutation.mutate(cancelDayModal.item.id);
  }

  function handleConfirmCancelEvent() {
    if (!cancelEventModal.item) return;

    cancelEventMutation.mutate(cancelEventModal.item.id);
  }

  return (
    <div className={styles.page}>
      <Link href={routes.events} className={styles.backLink}>
        <ArrowLeft size={18} aria-hidden="true" />
        Voltar para eventos
      </Link>

      {isLoading && <EventDetailSkeleton />}

      {isError && (
        <ErrorState
          title="Não foi possível carregar o evento"
          description="Verifique sua conexão e tente novamente. Se o evento ainda não foi publicado, ele só aparece para o circuito."
          action={
            <Button onClick={() => refetch()}>
              <RefreshCw size={18} aria-hidden="true" />
              Tentar novamente
            </Button>
          }
        />
      )}

      {event && (
        <div className={styles.content}>
          <div className={styles.header}>
            <div className={styles.headerTop}>
              <div className={styles.titleGroup}>
                <span className={styles.eventType}>{EVENT_TYPE_LABELS[event.type]}</span>
                <h1 className={styles.title}>{event.title}</h1>
              </div>
              <Badge variant={EVENT_STATUS_BADGE_VARIANTS[event.status]}>{EVENT_STATUS_LABELS[event.status]}</Badge>
            </div>

            {canManage && (
              <div className={styles.actions}>
                {canUpdateEventStatus(event.status) && (
                  <Button variant="ghost" onClick={() => updateModal.open(event)}>
                    <Pencil size={18} aria-hidden="true" />
                    Editar
                  </Button>
                )}
                {canDeleteEventStatus(event.status) && (
                  <Button variant="ghost" onClick={() => deleteModal.open(event)}>
                    <Trash2 size={18} aria-hidden="true" />
                    Excluir
                  </Button>
                )}
                {event.status === EVENT_STATUSES.DRAFT && (
                  <Button
                    variant="secondary"
                    onClick={() => publishModal.open(event)}
                    disabled={publishMutation.isPending}
                  >
                    <Send size={18} aria-hidden="true" />
                    {publishMutation.isPending ? "Publicando..." : "Publicar evento"}
                  </Button>
                )}
                {canCancelEventStatus(event.status) && isCircuitCoordinator && (
                  <Button variant="destructive" onClick={() => cancelEventModal.open(event)}>
                    <Ban size={18} aria-hidden="true" />
                    Cancelar evento
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className={styles.infoRow}>
            <Card>
              <h2 className={styles.cardTitle}>Informações gerais</h2>
              <InfoCard
                variant="grid"
                items={
                  (
                    [
                      {
                        label: "Valor da passagem",
                        value: formatCurrency(event.ticketPrice),
                        icon: <DollarSign size={20} aria-hidden="true" />,
                      },
                      {
                        label: "Prazo de inscrição",
                        value: formatEventDeadline(event.registrationDeadline),
                        icon: <CalendarDays size={20} aria-hidden="true" />,
                      },
                      {
                        label: "Prazo de pagamento",
                        value: formatEventDeadline(event.paymentDeadline),
                        icon: <Clock size={20} aria-hidden="true" />,
                      },
                      event.observations && {
                        label: "Observações",
                        value: <span className={styles.observations}>{event.observations}</span>,
                        icon: <FileText size={20} aria-hidden="true" />,
                      },
                    ] as (InfoCardItem | false)[]
                  ).filter(Boolean) as InfoCardItem[]
                }
              />
            </Card>

            <Card>
              <h2 className={styles.cardTitle}>Local</h2>
              <InfoCard
                variant="grid"
                items={[
                  {
                    label: "Local",
                    value: event.venue,
                    icon: <MapPin size={20} aria-hidden="true" />,
                  },
                  {
                    label: "Endereço",
                    value: event.address ?? "—",
                    icon: <MapPin size={20} aria-hidden="true" />,
                  },
                  {
                    label: "Cidade / UF",
                    value: formatEventCityState(event, " - ") || "—",
                    icon: <MapPin size={20} aria-hidden="true" />,
                  },
                ]}
              />
            </Card>
          </div>

          <Card>
            <h2 className={styles.cardTitle}>Dias do evento</h2>
            {event.days && event.days.length > 0 ? (
              <div className={styles.daysList}>
                {event.days.map((day) => (
                  <InfoCard
                    key={day.id}
                    variant="list"
                    header={
                      <>
                        <span className={styles.dayLabel}>{day.label}</span>
                        <div className={styles.dayHeaderRight}>
                          <Badge variant={EVENT_DAY_STATUS_BADGE_VARIANTS[day.status]}>
                            {EVENT_DAY_STATUS_LABELS[day.status]}
                          </Badge>
                          {canManage && (
                            <div className={styles.dayActionsDesktop}>
                              <ActionMenu
                                menuId={`day-actions-${day.id}`}
                                items={
                                  (
                                    [
                                      canUpdateEventDayTimes(event.status, day.status) && {
                                        id: "edit",
                                        label: "Editar horários",
                                        icon: <Pencil size={16} aria-hidden="true" />,
                                        onSelect: () => updateDayModal.open(day),
                                      },
                                      canCancelEventDay(event.status, day.status) &&
                                        isCircuitCoordinator && {
                                          id: "cancel",
                                          label: "Cancelar dia",
                                          icon: <XCircle size={16} aria-hidden="true" />,
                                          onSelect: () => cancelDayModal.open(day),
                                          variant: "danger" as const,
                                        },
                                    ] as (ActionMenuItem | false)[]
                                  ).filter(Boolean) as ActionMenuItem[]
                                }
                              />
                            </div>
                          )}
                        </div>
                      </>
                    }
                    items={[
                      {
                        label: "date",
                        value: `${formatDate(day.date)} (${formatWeekday(day.date)})`,
                        icon: <CalendarDays size={16} aria-hidden="true" />,
                      },
                      {
                        label: "departure",
                        value: `Saída: ${day.departureTime}`,
                        icon: <Clock size={16} aria-hidden="true" />,
                      },
                      {
                        label: "return",
                        value: `Retorno: ${day.returnTime}`,
                        icon: <Clock size={16} aria-hidden="true" />,
                      },
                    ]}
                    footerClassName={styles.dayFooter}
                    footer={
                      canManage ? (
                        <>
                          {canUpdateEventDayTimes(event.status, day.status) && (
                            <Button variant="ghost" size="small" onClick={() => updateDayModal.open(day)}>
                              <Pencil size={16} aria-hidden="true" />
                              Editar horários
                            </Button>
                          )}
                          {canCancelEventDay(event.status, day.status) && isCircuitCoordinator && (
                            <Button variant="ghost" size="small" onClick={() => cancelDayModal.open(day)}>
                              <XCircle size={16} aria-hidden="true" />
                              Cancelar dia
                            </Button>
                          )}
                        </>
                      ) : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              <p className={styles.emptyDays}>Nenhum dia cadastrado para este evento.</p>
            )}
          </Card>

          {event.status !== EVENT_STATUSES.DRAFT && (
            <EventEnrollmentsSection
              event={event}
              userRole={userRole ?? USER_ROLES.CONGREGATION_ASSISTANT}
              userCongregationId={userCongregationId}
            />
          )}
        </div>
      )}

      <UpdateEventFormModal
        open={updateModal.isOpen}
        onClose={updateModal.close}
        onSubmit={handleUpdateEvent}
        event={updateModal.item}
        userRole={userRole}
      />
      <UpdateEventDayFormModal
        open={updateDayModal.isOpen}
        onClose={updateDayModal.close}
        onSubmit={handleUpdateDay}
        day={updateDayModal.item}
      />
      <ConfirmDialog
        open={publishModal.isOpen}
        onClose={publishModal.close}
        onConfirm={handleConfirmPublish}
        title="Publicar Evento"
        message={`Tem certeza que deseja publicar o evento "${publishModal.item?.title}"? Depois disso, as congregações poderão visualizar o evento e iniciar as inscrições.`}
        confirmLabel="Publicar"
        loading={publishMutation.isPending}
      />
      <ConfirmDialog
        open={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleConfirmDelete}
        title="Excluir Evento"
        message={`Tem certeza que deseja excluir o evento "${deleteModal.item?.title}"? Essa ação apaga o evento e seus dias e não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteMutation.isPending}
        variant="destructive"
      />
      <ConfirmDialog
        open={cancelDayModal.isOpen}
        onClose={cancelDayModal.close}
        onConfirm={handleConfirmCancelDay}
        title="Cancelar Dia"
        message={
          event && event.days && isLastActiveDayInEvent(event.days)
            ? `Tem certeza que deseja cancelar "${cancelDayModal.item?.label}"? Este é o último dia ativo — o evento também será cancelado. Essa ação não pode ser desfeita.`
            : `Tem certeza que deseja cancelar "${cancelDayModal.item?.label}"? Essa ação não pode ser desfeita.`
        }
        confirmLabel="Cancelar dia"
        cancelLabel="Voltar"
        loading={cancelDayMutation.isPending}
        variant="destructive"
      />
      <ConfirmDialog
        open={cancelEventModal.isOpen}
        onClose={cancelEventModal.close}
        onConfirm={handleConfirmCancelEvent}
        title="Cancelar Evento"
        message={`Tem certeza que deseja cancelar o evento "${cancelEventModal.item?.title}"? Todos os dias serão cancelados e as inscrições encerradas. Essa ação não pode ser desfeita.`}
        confirmLabel="Cancelar evento"
        cancelLabel="Voltar"
        loading={cancelEventMutation.isPending}
        variant="destructive"
      />
    </div>
  );
}
