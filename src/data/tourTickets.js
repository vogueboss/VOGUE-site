// UI preview data for the TOUR ticket drawer. This is not a live inventory and
// must not be treated as a real booking source. Real availability, holds and
// payments must come from a backend that does not exist in this project yet.
export function getTourEvent(row) {
  const hasDate = Boolean(row?.date && row.date !== "—");
  return {
    city: row.city,
    date: row.date,
    venue: row.venue,
    doors: "19:00",
    hasBalcony: true,
    categories: [
      { id: "dancefloor", name: "DANCEFLOOR", description: "Standing · general entry", price: 2500, remaining: 120, soldOut: false, fewLeft: false },
      { id: "fanzone", name: "FAN ZONE", description: "Standing at the stage · separate entrance", price: 3500, remaining: 8, soldOut: false, fewLeft: true },
      { id: "balcony", name: "BALCONY", description: "Seated · choose your seats", price: 4500, remaining: 60, soldOut: false, fewLeft: false },
      { id: "vip", name: "VIP LOUNGE", description: "Private box · bar · early entry · signed poster", price: 9000, remaining: 0, soldOut: true, fewLeft: false },
    ],
    balcony: {
      rows: ["A", "B", "C", "D", "E"],
      seatsPerRow: 16,
      aisleAfter: 8,
      taken: ["A3", "A4", "B7", "B8", "C1", "C16", "D10", "E5", "E6"],
    },
    hasDate,
  };
}
