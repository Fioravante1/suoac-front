import { useRef } from "react";
import { Info, Plus } from "lucide-react";

import { passengersWithoutSeatOptions, type EventDayOccupancy } from "@/entities/bus";
import { keepPreviousData, useQuery } from "@/shared/api";
import { formatInstantDate, formatInstantTime, formatInteger, pluralize, usePagination } from "@/shared/lib";
import { ModalNext } from "@/shared/ui/modal-next";
import { Pagination } from "@/shared/ui/pagination";
import { SkeletonTableRows } from "@/shared/ui/skeleton";

import { getDayName } from "../../model";
import { OccupancyAction } from "../occupancy-action";
import { OccupancyErrorState } from "../occupancy-error-state";

import styles from "./without-seat-dialog.module.css";

type WithoutSeatDialogProps = Readonly<{
  eventId: string;
  day: EventDayOccupancy;
  canAddBus: boolean;
  onAddBus?: () => void;
  onClose: () => void;
}>;

/**
 * Quem está sem poltrona no dia, na ordem em que recebe as vagas que surgirem. Montada só enquanto
 * aberta: a lista é buscada quando alguém a abre, e sempre começa da primeira página.
 */
export function WithoutSeatDialog({ eventId, day, canAddBus, onAddBus, onClose }: WithoutSeatDialogProps) {
  const { page, setPage } = usePagination();
  const contentRef = useRef<HTMLDivElement>(null);
  const { data, isError, isPending, isPlaceholderData, refetch } = useQuery({
    ...passengersWithoutSeatOptions(eventId, day.id, page),
    // A página anterior fica à vista até a nova chegar, e a fila é sempre conferida na API: ela
    // encolhe quando alguém libera um lugar ou adiciona um ônibus.
    placeholderData: keepPreviousData,
    staleTime: 0,
    throwOnError: false,
  });

  const total = data?.meta.total ?? day.withoutSeat;
  const firstOrder = data ? (data.meta.page - 1) * data.meta.limit + 1 : 1;
  const hasFailed = isError && !data;
  const isEmpty = data?.meta.total === 0;
  const lastPage = Math.max(1, data?.meta.totalPages ?? page);

  // A fila encolheu e esta página deixou de existir: recua para a última que existe.
  if (!isPlaceholderData && page > lastPage) setPage(lastPage);

  // O botão usado pode sumir ou ficar desabilitado: o foco vai para o conteúdo, que continua lá.
  function changePage(nextPage: number) {
    contentRef.current?.focus();
    contentRef.current?.scrollIntoView({ block: "start" });
    setPage(nextPage);
  }

  function retry() {
    contentRef.current?.focus();
    void refetch();
  }

  // "02/10, 19:40": o ano não ajuda a comparar inscrições do mesmo evento.
  function formatRegistration(isoDate: string): string {
    return `${formatInstantDate(isoDate).slice(0, 5)}, ${formatInstantTime(isoDate)}`;
  }

  return (
    <ModalNext
      open
      onClose={onClose}
      title={`Sem poltrona · ${getDayName(day)}`}
      subtitle={`${formatInteger(total)} ${pluralize(total, "passageiro", "passageiros")}, por ordem de inscrição`}
      className={styles.modal}
      footer={
        <div className={styles.footer}>
          <OccupancyAction label="Fechar" variant="ghost" size="large" onClick={onClose} />
          {canAddBus && (
            <OccupancyAction label="Adicionar ônibus" variant="primary" size="large" icon={Plus} onClick={onAddBus} />
          )}
        </div>
      }
    >
      <p className={styles.info}>
        <Info size={18} strokeWidth={1.9} aria-hidden="true" className={styles.infoIcon} />
        Quando um lugar vagar, ele vai para quem se inscreveu primeiro. Ao adicionar um ônibus, cada congregação é
        alocada junta.
      </p>

      <div ref={contentRef} className={styles.content} role="group" aria-label="Lista de espera" tabIndex={-1}>
        {isPending && <SkeletonTableRows rows={5} />}
        {hasFailed && <OccupancyErrorState title="Não foi possível carregar a lista" onRetry={retry} />}
        {isEmpty && <p className={styles.empty}>Todos os passageiros deste dia já têm poltrona.</p>}

        {data && !isEmpty && (
          // Recebe o foco para a lista rolar pelo teclado.
          <ol className={styles.list} start={firstOrder} tabIndex={0} aria-label="Passageiros sem poltrona">
            {data.data.map((passenger, index) => (
              <li key={passenger.eventPassengerId} className={styles.item}>
                <span className={styles.order}>{firstOrder + index}</span>
                <span className={styles.person}>
                  <span className={styles.name}>{passenger.name}</span>
                  <span className={styles.congregation}>{passenger.congregationName}</span>
                </span>
                <time className={styles.date} dateTime={passenger.registeredAt}>
                  {formatRegistration(passenger.registeredAt)}
                </time>
              </li>
            ))}
          </ol>
        )}

        {data && <Pagination page={page} totalPages={data.meta.totalPages} onPageChange={changePage} />}
      </div>
    </ModalNext>
  );
}
