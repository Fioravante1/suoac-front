import type { CSSProperties } from "react";

import { pluralize } from "@/shared/lib";

import { buildBusSeats, countFreeSeats, hasRestroom, type BusOccupancy, type BusSeat } from "../../model";

import styles from "./bus-seat-map.module.css";

type BusSeatMapProps = Readonly<{
  bus: Pick<BusOccupancy, "number" | "capacity" | "occupiedSeats">;
  /** Em pé, com a frente para cima (desktop), ou deitada, com a frente à esquerda (celular e tablet). */
  orientation: "vertical" | "horizontal";
}>;

/**
 * A planta do ônibus com as poltronas ocupadas (cheias) e livres (só o contorno). É uma imagem: o
 * nome acessível diz os números, para quem não enxerga a cor nem o desenho.
 */
export function BusSeatMap({ bus, orientation }: BusSeatMapProps) {
  const seats = buildBusSeats(bus.capacity, bus.occupiedSeats);
  const rowCount = Math.max(0, ...seats.map((seat) => seat.row + 1));
  const free = countFreeSeats(bus);
  const description = `Ônibus ${bus.number}: ${bus.occupiedSeats.length} de ${bus.capacity} poltronas ocupadas, ${free} ${pluralize(free, "livre", "livres")}`;

  // O CSS decide qual é linha e qual é coluna conforme a orientação.
  function getSeatStyle(seat: BusSeat) {
    return { "--seat-row": seat.row + 1, "--seat-column": seat.column + 1, "--seat-index": seat.row } as CSSProperties;
  }

  return (
    <span className={styles.bus} data-orientation={orientation} role="img" aria-label={description}>
      <span className={styles.windshield} />
      {orientation === "vertical" && (
        <>
          <span className={styles.steeringWheel} />
          <span className={styles.door} />
          <span className={styles.mirrors} />
          <span className={styles.frontWheels} />
          <span className={styles.backWheels} />
        </>
      )}
      <span className={styles.seats} style={{ "--row-count": rowCount } as CSSProperties}>
        {seats.map((seat) => (
          <span
            key={seat.number}
            className={styles.seat}
            data-occupied={seat.isOccupied || undefined}
            style={getSeatStyle(seat)}
          />
        ))}
        {hasRestroom(seats) && <span className={styles.restroom} />}
      </span>
    </span>
  );
}
