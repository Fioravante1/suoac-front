import { useState } from "react";
import { Pagination } from "suoac-front";

export const PaginaDoisDeCinco = () => {
  const [page, setPage] = useState(2);

  return <Pagination page={page} totalPages={5} onPageChange={setPage} />;
};
