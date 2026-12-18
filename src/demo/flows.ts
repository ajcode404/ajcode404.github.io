// One payment, three worlds: the data behind the home-page demo.
// `node` is the actor drawn in the SVG (keep it short), `label` the step
// title, `what` what happens, `risk` what can go wrong and how to design for it.

export type Step = { id: string; node: string; label: string; what: string; risk: string };
export type Flow = { id: "upi" | "card" | "payout"; tab: string; place: string; steps: Step[] };

export const flows: Flow[] = [
  {
    id: "upi",
    tab: "UPI collect",
    place: "Mumbai",
    steps: [
      {
        id: "upi-merchant",
        node: "Merchant app",
        label: "Create a collect request",
        what: "The merchant creates an order and asks its payment service provider to send a collect request to the payer's UPI ID, with its own transaction reference and an expiry.",
        risk: "The payer may never act on it. Set an explicit expiry and keep the order pending until a final state arrives; never assume success or failure early.",
      },
      {
        id: "upi-psp",
        node: "Merchant's PSP",
        label: "PSP validates and forwards",
        what: "The PSP validates the request and passes it to the UPI switch. Its acknowledgement means \"accepted\", not \"paid\".",
        risk: "A timeout here doesn't tell you whether the request went through. Check status on the original reference before resending, so one order never has two live requests.",
      },
      {
        id: "upi-switch",
        node: "UPI switch (NPCI)",
        label: "Switch routes the request",
        what: "NPCI's UPI switch reads the handle in the payer's UPI ID and routes the collect request to the payer's PSP, which shows it in their UPI app.",
        risk: "Routing is outside your control and can slow down at peak times or when a bank is degraded. Design for answers that take minutes, and show the user a clear pending state.",
      },
      {
        id: "upi-approve",
        node: "Payer's UPI app",
        label: "Payer approves with PIN",
        what: "The payer approves in their UPI app with their UPI PIN, which their bank verifies. The switch then has the payer's bank debit the account and the payee's bank credit it.",
        risk: "The payer can decline, ignore or let the request expire. These are normal outcomes, so model declined and expired as first-class states, not errors.",
      },
      {
        id: "upi-callback",
        node: "Async callback",
        label: "Result arrives by callback",
        what: "The final result travels back through the switch to the PSP, which notifies the merchant with a server-to-server callback.",
        risk: "Callbacks can arrive twice, out of order, or never. Make the handler idempotent, keyed on the transaction reference, and allow only forward state transitions.",
      },
      {
        id: "upi-recon",
        node: "Status check & recon",
        label: "Poll, then reconcile",
        what: "Anything still pending after a grace period is checked with the PSP's status API. Each day, orders are reconciled against the PSP's settlement report.",
        risk: "Money can move at the bank while your system still says pending. The status-poll fallback and daily reconciliation close that gap; they are part of the flow, not a back-office chore.",
      },
    ],
  },
  {
    id: "card",
    tab: "Card tap",
    place: "Dublin",
    steps: [
      {
        id: "card-tap",
        node: "Terminal",
        label: "Customer taps to pay",
        what: "The terminal reads the contactless card or phone wallet over NFC and builds an authorisation request carrying a cryptogram from the card's chip or the phone's wallet.",
        risk: "Connectivity in a shop or restaurant is unreliable. Decide up front what an offline terminal does: decline, or store and forward under a limit and accept that risk.",
      },
      {
        id: "card-acquirer",
        node: "Acquirer (e.g. Adyen)",
        label: "Terminal sends to acquirer",
        what: "The terminal, or the backend behind it, sends the authorisation to the acquirer with a unique reference for this attempt.",
        risk: "If the response is lost you don't know whether the card was charged. On timeout, reverse or void that reference instead of retrying as a fresh charge.",
      },
      {
        id: "card-scheme",
        node: "Card scheme",
        label: "Scheme routes to issuer",
        what: "The acquirer passes the request over the card scheme's network, such as Visa or Mastercard, which routes it to the bank that issued the card.",
        risk: "If the issuer is unreachable, the scheme may stand in and decide for it, or return 'issuer unavailable'. Treat that as a soft decline that can be retried, unlike a hard decline.",
      },
      {
        id: "card-issuer",
        node: "Issuer authorises",
        label: "Issuer approves or declines",
        what: "The issuer checks the cryptogram, the available funds and its fraud rules, then approves with an auth code or declines with a reason code.",
        risk: "Declines are normal, and reason codes vary by issuer and market. Map them to a few clear messages for staff, and never retry a hard decline automatically.",
      },
      {
        id: "card-response",
        node: "Response to terminal",
        label: "Result shown at the till",
        what: "The answer travels back the same path to the terminal, which shows the result and offers a receipt. The funds are authorised, not yet captured.",
        risk: "The terminal can reboot or the customer can walk away before the answer lands. Persist each attempt before sending it, so a restart can finish or reverse it.",
      },
      {
        id: "card-events",
        node: "Event stream",
        label: "Payment events published",
        what: "The backend publishes the payment's lifecycle events, such as authorised, captured and refunded, to a message stream for reporting and accounting.",
        risk: "Delivery is at-least-once, so consumers will see duplicates and sometimes reordering. Dedupe by event id and make every consumer idempotent.",
      },
      {
        id: "card-settlement",
        node: "Reporting & settlement",
        label: "Settle and report",
        what: "The acquirer settles captured payments in batches, and the merchant gets reports that tie sales, fees and payouts together per location.",
        risk: "Each market has its own currency, tax and reporting rules. Store amounts in minor units with an explicit currency, and keep market rules in configuration, not code paths.",
      },
    ],
  },
  {
    id: "payout",
    tab: "Marketplace payout",
    place: "Amsterdam",
    steps: [
      {
        id: "payout-checkout",
        node: "Buyer checkout",
        label: "Buyer pays the marketplace",
        what: "The buyer pays for an item. The money is collected through the marketplace's payment provider, not sent straight to the seller.",
        risk: "The buyer or the client may submit twice. An idempotency key on the order makes the second attempt return the first payment instead of charging again.",
      },
      {
        id: "payout-hold",
        node: "Funds held",
        label: "Funds held until delivery",
        what: "The payment is recorded in a ledger as owed to the seller but held, so the buyer is protected until the item arrives.",
        risk: "Held money is easy to lose track of. Record every movement as balanced ledger entries, so what each seller is owed can always be derived from them.",
      },
      {
        id: "payout-delivered",
        node: "Delivery confirmed",
        label: "Delivery releases funds",
        what: "Tracking data or the buyer confirms delivery, which releases the funds for payout once any dispute window has passed.",
        risk: "Delivery signals can be late, missing or duplicated. Make the release idempotent per order line, with a timeout that releases or escalates when no signal comes.",
      },
      {
        id: "payout-calc",
        node: "Payout calculated",
        label: "Commission and tax deducted",
        what: "Each line's payout is the item price minus the marketplace commission and the VAT charged on that commission, under the seller's country rules.",
        risk: "Rounding across lines and currencies drifts. Compute in minor units, round once per line by a stated rule, and keep the breakdown so every cent can be explained.",
      },
      {
        id: "payout-batch",
        node: "Payout batch",
        label: "Batched bank transfers",
        what: "Released payout lines are grouped per seller into a batch and sent as bank transfers through the payment provider.",
        risk: "A retried batch can pay a seller twice; a dropped one can pay them never. Give each payout line an idempotency key, and reconcile every batch against the ledger.",
      },
      {
        id: "payout-return",
        node: "Return or refund",
        label: "Return adjusts the payout",
        what: "If the buyer returns an item or gets a partial refund, the seller's payout is reduced, or recovered from later payouts if it has already been paid.",
        risk: "Partial returns break any model that stores only order totals. Keep line-item detail through the whole flow, so an adjustment points at exactly what it reverses.",
      },
    ],
  },
];
