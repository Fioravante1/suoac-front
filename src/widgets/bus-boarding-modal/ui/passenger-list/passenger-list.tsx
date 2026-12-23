import { useId, useState } from "react";
import { Download, Search } from "lucide-react";

import type { BusPassenger } from "@/entities/bus";
import { PAYMENT_STATUS_LABELS } from "@/entities/event-passenger";

import {
  PASSENGER_FILTERS,
  PASSENGER_FILTER_LABELS,
  countOpenPayments,
  filterPassengers,
  type PassengerFilter,
} from "../../model";
import { BoardingAction } from "../boarding-action";
import { PAYMENT_TONE_CLASS } from "../payment-marker";

import styles from "./passenger-list.module.css";

type PassengerListProps = Readonly<{
  passengers: readonly BusPassenger[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}>;

/** Todos os passageiros do ônibus, com busca e o filtro de quem ainda deve. */
export function PassengerList({ passengers, selectedId, onSelect }: PassengerListProps) {
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PassengerFilter>(PASSENGER_FILTERS.ALL);

  const visible = filterPassengers(passengers, query, filter);
  const counts: Record<PassengerFilter, number> = {
    [PASSENGER_FILTERS.ALL]: passengers.length,
    [PASSENGER_FILTERS.OPEN_PAYMENT]: countOpenPayments(passengers),
  };

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.toolbar}>
        <h3 id={titleId} className={styles.title}>
          Passageiros
        </h3>
        <label className={styles.search}>
          <Search size={16} strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            className={styles.input}
            value={query}
            aria-label="Buscar neste ônibus"
            placeholder="Buscar neste ônibus"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className={styles.filters} role="group" aria-label="Filtrar passageiros">
          {Object.values(PASSENGER_FILTERS).map((value) => (
            <button
              key={value}
              type="button"
              className={styles.filter}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {PASSENGER_FILTER_LABELS[value]} <span className={styles.count}>{counts[value]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.export}>
        <BoardingAction label="Exportar" icon={Download} className={styles.exportAction} />
      </div>

      <div className={styles.results}>
        {visible.length > 0 && (
          <ul className={styles.list}>
            {visible.map((passenger) => (
              <li key={passenger.eventPassengerId}>
                <button
                  type="button"
                  className={`${styles.passenger} ${PAYMENT_TONE_CLASS}`}
                  data-payment={passenger.paymentStatus}
                  aria-pressed={passenger.eventPassengerId === selectedId}
                  onClick={() => onSelect(passenger.eventPassengerId)}
                >
                  <span className={styles.seat}>{passenger.seatNumber}</span>
                  <span className={styles.person}>
                    <span className={styles.name}>{passenger.name}</span>
                    <span className={styles.congregation}>{passenger.congregationName}</span>
                  </span>
                  <span className={styles.status}>{PAYMENT_STATUS_LABELS[passenger.paymentStatus]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className={styles.empty}>
          {visible.length === 0 && "Nenhum passageiro encontrado neste ônibus"}
        </p>
      </div>
    </section>
  );
}
