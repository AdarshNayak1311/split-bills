import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Receipt, Wallet } from "lucide-react";
import { api } from "../api";
import { Avatar, Form, Loading, Modal, Notice } from "../components/UI";
import useData from "../components/useData";
import { paise, rupees, decimal } from "../utils/money";

function ExpenseForm({ user, group, save }) {
  return (
    <Form
      title="Add expense"
      submit={(data) =>
        save("expenses", { ...data, amount: paise(data.amount) })
      }
    >
      <label>
        Description
        <input
          required
          name="description"
          maxLength={160}
          placeholder="Dinner"
        />
      </label>
      <label>
        Amount (₹)
        <input required name="amount" inputMode="decimal" placeholder="0.00" />
      </label>
      <label>
        Paid by
        <select name="paidBy" defaultValue={user._id}>
          {group.members.map((person) => (
            <option key={person._id} value={person._id}>
              {person.name}
            </option>
          ))}
        </select>
      </label>
      <p>Split equally among all {group.members.length} members.</p>
    </Form>
  );
}

function PaymentForm({ balances, names, save, payment }) {
  function choices(rows) {
    return rows.map(({ userId, amount }) => (
      <option key={userId} value={userId}>
        {names[userId]} · {rupees(Math.abs(amount))}
      </option>
    ));
  }
  return (
    <Form
      title="Record payment"
      submit={(data) =>
        save("settlements", { ...data, amount: paise(data.amount) })
      }
    >
      <p>
        Record a payment made outside Split Bills. No money will be transferred.
      </p>
      <label>
        From
        <select name="fromUserId" defaultValue={payment.fromUserId}>
          {choices(balances.filter((row) => row.amount < 0))}
        </select>
      </label>
      <label>
        To
        <select name="toUserId" defaultValue={payment.toUserId}>
          {choices(balances.filter((row) => row.amount > 0))}
        </select>
      </label>
      <label>
        Amount (₹)
        <input
          required
          inputMode="decimal"
          name="amount"
          placeholder="0.00"
          defaultValue={payment.amount ? decimal(payment.amount) : ""}
        />
      </label>
    </Form>
  );
}
export default function Details({ user }) {
  const { id } = useParams();
  const url = "/groups/" + id;
  const { data, error, reload } = useData(url);
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");
  async function save(path, body) {
    await api.post(url + "/" + path, body);
    setModal(null);
    setNotice(path === "expenses" ? "Expense added." : "Payment recorded.");
    reload();
  }
  const back = (
    <Link
      to="/groups"
      className="inline-flex items-center gap-2 font-semibold text-teal-800"
    >
      <ArrowLeft size={18} /> My groups
    </Link>
  );
  if (error)
    return (
      <>
        {back}
        <Notice error={error} />
        <button className="secondary" onClick={reload}>
          Retry
        </button>
      </>
    );
  if (!data)
    return (
      <>
        {back}
        <Loading />
      </>
    );
  const { group, expenses, balances, suggestions, settlements } = data;
  const names = Object.fromEntries(
    group.members.map((person) => [person._id, person.name]),
  );
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  return (
    <>
      {back}
      <div className="row flex-wrap">
        <div className="min-w-0">
          <h1>{group.name}</h1>
          <p className="mt-2">{Object.values(names).join(" · ")}</p>
        </div>
        <button className="primary" onClick={() => setModal("expense")}>
          <Plus />
          Add expense
        </button>
      </div>
      <Notice>{notice}</Notice>
      <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start">
        <div className="space-y-5">
          <section className="card total">
            <div className="row">
              Total group expenses
              <Wallet />
            </div>
            <strong className="block text-3xl mt-3">{rupees(total)}</strong>
          </section>
          <section className="card">
            <h2>Member balances</h2>
            {balances.map(({ userId, amount }) => (
              <div className="entry" key={userId}>
                <Avatar name={names[userId]} />
                <strong>{names[userId]}</strong>
                <div
                  className={
                    "ml-auto text-right " +
                    (amount > 0
                      ? "text-emerald-700"
                      : amount < 0
                        ? "text-red-700"
                        : "text-slate-500")
                  }
                >
                  <strong>{rupees(Math.abs(amount))}</strong>
                  <div className="text-xs">
                    {amount > 0
                      ? "To receive"
                      : amount < 0
                        ? "Owes"
                        : "Settled"}
                  </div>
                </div>
              </div>
            ))}
          </section>
          <section className="card">
            <h2>Suggested payments</h2>
            {!suggestions.length ? (
              <p className="mt-3">Everyone is settled.</p>
            ) : (
              <>
                {suggestions.map((item) => (
                  <div
                    key={item.fromUserId + item.toUserId}
                    className="entry flex-wrap"
                  >
                    <div className="flex-1 min-w-32">
                      {names[item.fromUserId]} pays {names[item.toUserId]}
                      <strong className="block">{rupees(item.amount)}</strong>
                    </div>
                    <button
                      className="secondary"
                      onClick={() => setModal(item)}
                    >
                      Record
                    </button>
                  </div>
                ))}
                <button
                  className="secondary w-full mt-3"
                  onClick={() => setModal({})}
                >
                  Settle up
                </button>
              </>
            )}
          </section>
        </div>
        <div className="space-y-5">
          <section className="card">
            <h2>Expenses</h2>
            {!expenses.length && (
              <p className="mt-4">
                No expenses yet. Add a bill to see everyone’s share.
              </p>
            )}
            {expenses.map((item) => (
              <div className="entry" key={item._id}>
                <Receipt className="shrink-0 text-teal-700" />
                <div>
                  <strong>{item.description}</strong>
                  <p className="text-sm">
                    Paid by {names[item.paidBy]} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString("en-IN")}
                  </p>
                  <details>
                    <summary>View split</summary>
                    {item.shares.map((share) => (
                      <p className="text-xs mt-1" key={share.userId}>
                        {names[share.userId]} · {rupees(share.amount)}
                      </p>
                    ))}
                  </details>
                </div>
                <strong className="ml-auto">{rupees(item.amount)}</strong>
              </div>
            ))}
          </section>
          <section className="card">
            <h2>Settlement history</h2>
            {!settlements.length && (
              <p className="mt-4">No payments recorded yet.</p>
            )}
            {settlements.map((item) => (
              <div className="entry" key={item._id}>
                <div>
                  {names[item.fromUserId]} paid {names[item.toUserId]}
                  <p className="text-sm">
                    {new Date(item.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <strong className="ml-auto text-emerald-700">
                  {rupees(item.amount)}
                </strong>
              </div>
            ))}
          </section>
        </div>
      </div>
      {modal && modal !== "expense" && (
        <Modal title="Settle up" close={() => setModal(null)}>
          <PaymentForm
            balances={balances}
            names={names}
            save={save}
            payment={modal}
          />
        </Modal>
      )}
      {modal === "expense" && (
        <Modal title="Add expense" close={() => setModal(null)}>
          <ExpenseForm group={group} user={user} save={save} />
        </Modal>
      )}
    </>
  );
}
