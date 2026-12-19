import { useState } from "react";
import { Link } from "react-router-dom";
import { Users, Plus, ArrowUpRight } from "lucide-react";
import { api } from "../api";
import { Avatar, Form, Loading, Modal, Notice } from "../components/UI";
import useData from "../components/useData";

function CreateGroup({ user, done }) {
  const { data, error, reload } = useData("/users");
  const [selected, setSelected] = useState([]);
  function toggle(id) {
    setSelected(
      selected.includes(id)
        ? selected.filter((value) => value !== id)
        : [...selected, id],
    );
  }
  return (
    <Form
      title="Create group"
      disabled={!selected.length}
      submit={async ({ name }) => {
        await api.post("/groups", { name, memberIds: selected });
        done();
      }}
    >
      <label>
        Group name
        <input name="name" placeholder="Goa trip" maxLength={80} required />
      </label>
      <h3>Choose members</h3>
      <p>You’re automatically included. Pick at least one friend.</p>
      {error ? (
        <>
          <Notice error={error} />
          <button type="button" className="secondary" onClick={reload}>
            Retry
          </button>
        </>
      ) : !data ? (
        <Loading />
      ) : (
        data.map((person) => (
          <label key={person._id} className="person">
            <Avatar name={person.name} />
            {person.name}
            {user._id === person._id ? " (you)" : ""}
            <input
              type="checkbox"
              disabled={user._id === person._id}
              checked={user._id === person._id || selected.includes(person._id)}
              onChange={() => toggle(person._id)}
            />
          </label>
        ))
      )}
    </Form>
  );
}
export default function Groups({ user }) {
  const { data, error, reload } = useData("/groups");
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <>
      <div className="row flex-wrap">
        <div>
          <h1>My groups</h1>
          <p className="mt-1">Manage expenses with friends.</p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setOpen(true);
            setNotice("");
          }}
        >
          <Plus />
          Create group
        </button>
      </div>
      <Notice>{notice}</Notice>
      {error ? (
        <>
          <Notice error={error} />
          <button className="secondary" onClick={reload}>
            Retry
          </button>
        </>
      ) : !data ? (
        <Loading />
      ) : !data.length ? (
        <section className="card text-center py-16">
          <Users className="badge mx-auto" />
          <h2 className="mt-5">No groups yet</h2>
          <p className="mt-2">
            Create your first group to start splitting bills.
          </p>
        </section>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((group) => (
            <Link
              key={group._id}
              className="card hover:border-emerald-500"
              to={"/groups/" + group._id}
            >
              <div className="row">
                <Users className="badge" />
                <ArrowUpRight className="text-slate-500" />
              </div>
              <h2 className="mt-5">{group.name}</h2>
              <p>{group.members.length} members</p>
              <div className="flex gap-2 mt-5 mb-2">
                {group.members.map((person) => (
                  <Avatar key={person._id} name={person.name} />
                ))}
              </div>
              <p className="text-sm">
                {group.members.map((person) => person.name).join(", ")}
              </p>
            </Link>
          ))}
        </div>
      )}
      {open && (
        <Modal title="Create group" close={() => setOpen(false)}>
          <CreateGroup
            user={user}
            done={() => {
              setOpen(false);
              setNotice("Group created.");
              reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}
