import { useEffect, useMemo, useState } from "react";
import logo from "./assets/jsee_logo.png";
import { supabase } from "./supabaseClient.js";

const emptyJoinForm = { name: "", email: "", phone: "", organization: "", parish: "", specialty: "", message: "" };
const emptyMember = { name: "New Member", title: "Energy Manager", parish: "Kingston", specialty: "Energy Efficiency", organization: "", email: "", phone: "", certification: "", cert_id: "", certified_date: "", cem_since: "", bio: "New member profile. Edit this information.", photo_path: "", display_order: 999 };

function encodeFormData(data) { return new URLSearchParams(data).toString(); }
function getPhotoUrl(photoPath) { if (!photoPath) return logo; const { data } = supabase.storage.from("member-photos").getPublicUrl(photoPath); return data.publicUrl || logo; }

function MemberAvatar({ member, size = "large" }) {
  const className = size === "small" ? "h-12 w-12 rounded-full border-2 border-lime-400 bg-white object-cover p-1" : "h-28 w-28 rounded-full border-4 border-lime-400 bg-white object-cover p-1 shadow-lg";
  return <img src={getPhotoUrl(member?.photo_path)} alt={member?.name || "Member"} className={className} />;
}

function InfoCard({ label, value }) { return <div className="rounded-2xl bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-500">{label}</p><p className="font-medium text-slate-900">{value}</p></div>; }

function MemberProfileModal({ member, onClose }) {
  if (!member) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"><div className="flex justify-end"><button onClick={onClose} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200">Close</button></div><div className="mt-2 text-center"><div className="flex justify-center"><MemberAvatar member={member} /></div><h2 className="mt-4 text-3xl font-bold text-green-950">{member.name}</h2><p className="text-slate-600">{member.title || "Energy Manager"}</p><div className="mt-4 flex flex-wrap justify-center gap-2"><span className="rounded-full bg-lime-100 px-3 py-1 text-sm font-medium text-green-900">{member.specialty}</span><span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-900">{member.parish}</span></div><p className="mx-auto mt-6 max-w-xl text-left leading-7 text-slate-700">{member.bio || "Member bio not available."}</p><div className="mt-6 grid gap-4 text-left md:grid-cols-2"><InfoCard label="Organization" value={member.organization || "Not provided"} /><InfoCard label="Email" value={member.email || "Not provided"} /><InfoCard label="Phone" value={member.phone || "Not provided"} /></div></div></div></div>;
}

function AdminLogin({ onBack }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [status, setStatus] = useState("");
  async function submit(event) { event.preventDefault(); setStatus("Signing in..."); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) setStatus(error.message); else setStatus(""); }
  return <div className="min-h-screen bg-slate-50 px-6 py-8"><div className="mx-auto max-w-md rounded-3xl bg-white p-8 shadow-xl"><button onClick={onBack} className="mb-6 rounded-xl bg-slate-100 px-4 py-2 text-slate-700">Back to Site</button><h1 className="text-3xl font-bold text-green-950">Admin Login</h1><p className="mt-2 text-slate-600">Sign in with the admin email and password.</p><form onSubmit={submit} className="mt-6 space-y-4"><div><label className="mb-1 block text-sm font-semibold text-slate-600">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" required /></div><div><label className="mb-1 block text-sm font-semibold text-slate-600">Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" required /></div><button className="w-full rounded-xl bg-green-800 px-6 py-3 font-semibold text-white hover:bg-green-900">Login</button>{status && <p className="text-sm font-semibold text-red-700">{status}</p>}</form></div></div>;
}

function AdminPage({ members, onRefresh, onBack, onLogout }) {
  const [selectedId, setSelectedId] = useState(members[0]?.id || "");
  const [isCreating, setIsCreating] = useState(false);
  const selected = members.find((m) => String(m.id) === String(selectedId));
  const [form, setForm] = useState({});
  const [photo, setPhoto] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!isCreating && selected) {
      setForm(selected);
      setPhoto(null);
      setStatus("");
    }
  }, [selectedId, selected?.id, isCreating]);

  async function uploadPhoto(memberId, existingPhotoPath = "") {
    if (!photo) return existingPhotoPath || "";

    const extension = photo.name.split(".").pop() || "jpg";
    const path = `${memberId}/${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from("member-photos")
      .upload(path, photo, { upsert: true });

    if (error) throw error;
    return path;
  }

  function memberPayload(photoPath = "") {
    return {
      name: form.name?.trim() || "Unnamed Member",
      title: form.title?.trim() || "",
      parish: form.parish?.trim() || "",
      specialty: form.specialty?.trim() || "",
      organization: form.organization?.trim() || "",
      email: form.email?.trim() || "",
      phone: form.phone?.trim() || "",
      certification: form.certification?.trim() || "",
      cert_id: form.cert_id?.trim() || "",
      certified_date: form.certified_date || null,
      cem_since: form.cem_since || null,
      bio: form.bio?.trim() || "",
      photo_path: photoPath,
      display_order: Number(form.display_order || 999),
    };
  }

  function addMember() {
    setIsCreating(true);
    setSelectedId("");
    setForm({ ...emptyMember });
    setPhoto(null);
    setStatus("");
  }

  async function saveMember(event) {
    event.preventDefault();
    setStatus("Saving...");

    try {
      if (isCreating) {
        // Create the database row only when Save Member is clicked.
        // Photo upload happens afterward because Supabase generates the UUID.
        const { data: created, error: insertError } = await supabase
          .from("members")
          .insert(memberPayload(""))
          .select()
          .single();

        if (insertError) throw insertError;

        let photoPath = "";
        try {
          if (photo) {
            photoPath = await uploadPhoto(created.id, "");

            const { error: photoUpdateError } = await supabase
              .from("members")
              .update({ photo_path: photoPath })
              .eq("id", created.id);

            if (photoUpdateError) throw photoUpdateError;
          }
        } catch (photoError) {
          // Do not leave a half-created member behind if its photo cannot be saved.
          if (photoPath) {
            await supabase.storage.from("member-photos").remove([photoPath]);
          }
          await supabase.from("members").delete().eq("id", created.id);
          throw photoError;
        }

        await onRefresh();
        setIsCreating(false);
        setSelectedId(created.id);
        setPhoto(null);
        setStatus("Member added successfully.");
        return;
      }

      if (!selected) return;

      const photoPath = await uploadPhoto(selected.id, selected.photo_path);

      const { error } = await supabase
        .from("members")
        .update(memberPayload(photoPath))
        .eq("id", selected.id);

      if (error) throw error;

      await onRefresh();
      setPhoto(null);
      setStatus("Saved.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  function cancelNewMember() {
    setIsCreating(false);
    const firstMemberId = members[0]?.id || "";
    setSelectedId(firstMemberId);
    setForm(members[0] || {});
    setPhoto(null);
    setStatus("");
  }

  async function deleteSelectedMember() {
    if (
      !selected ||
      !window.confirm(`Remove ${selected.name}? This cannot be undone.`)
    ) {
      return;
    }

    setStatus("Removing member...");

    try {
      const { error } = await supabase
        .from("members")
        .delete()
        .eq("id", selected.id);

      if (error) throw error;

      if (selected.photo_path) {
        await supabase.storage
          .from("member-photos")
          .remove([selected.photo_path]);
      }

      const remaining = members.filter((m) => m.id !== selected.id);
      await onRefresh();
      setSelectedId(remaining[0]?.id || "");
      setStatus("Member removed.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  const showForm = isCreating || selected;

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={onBack}
            className="rounded-xl bg-green-800 px-4 py-2 text-white"
          >
            Back to Site
          </button>
          <button
            onClick={onLogout}
            className="rounded-xl bg-slate-700 px-4 py-2 text-white"
          >
            Logout
          </button>
        </div>

        <h1 className="text-4xl font-bold text-green-950">Member Admin</h1>
        <p className="mt-2 text-slate-600">
          Edit member profiles, upload pictures, add members, or remove members.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-[280px_1fr]">
          <div className="rounded-2xl bg-white p-4 shadow">
            <button
              onClick={addMember}
              disabled={isCreating}
              className="mb-4 w-full rounded-xl bg-lime-600 px-4 py-2 font-semibold text-white hover:bg-lime-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCreating ? "Adding New Member" : "Add Member"}
            </button>

            <label className="mb-2 block font-semibold">Select Member</label>
            <select
              value={selectedId}
              disabled={isCreating}
              onChange={(e) => {
                setIsCreating(false);
                setSelectedId(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            {isCreating && (
              <div className="mt-6 rounded-xl bg-lime-50 p-4 text-sm text-green-900">
                Fill in the new member information, then click Save Member.
                Nothing has been added to the database yet.
              </div>
            )}

            {!isCreating && selected && (
              <>
                <div className="mt-6 flex justify-center">
                  <MemberAvatar member={selected} />
                </div>
                <button
                  type="button"
                  onClick={deleteSelectedMember}
                  className="mt-6 w-full rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                >
                  Remove Member
                </button>
              </>
            )}
          </div>

          {showForm ? (
            <form
              onSubmit={saveMember}
              className="rounded-2xl bg-white p-6 shadow"
            >
              {isCreating && (
                <div className="mb-5 flex items-center justify-between rounded-xl border border-lime-200 bg-lime-50 p-4">
                  <div>
                    <p className="font-semibold text-green-950">New Member</p>
                    <p className="text-sm text-green-800">
                      The record will be created when you click Save Member.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={cancelNewMember}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["name", "Name"],
                  ["title", "Title"],
                  ["parish", "Parish"],
                  ["specialty", "Specialty"],
                  ["organization", "Organization"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["certification", "Certification"],
                  ["cert_id", "Certification ID"],
                  ["certified_date", "Certified Date"],
                  ["cem_since", "CEM Since"],
                  ["display_order", "Display Order"],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="mb-1 block text-sm font-semibold text-slate-600">
                      {label}
                    </label>
                    <input
                      type={
                        ["certified_date", "cem_since"].includes(field)
                          ? "date"
                          : field === "email"
                          ? "email"
                          : "text"
                      }
                      value={form[field] || ""}
                      onChange={(e) =>
                        setForm({ ...form, [field]: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Bio
                </label>
                <textarea
                  rows="5"
                  value={form.bio || ""}
                  onChange={(e) =>
                    setForm({ ...form, bio: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Profile Picture
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPhoto(e.target.files?.[0] || null)
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-xl bg-green-800 px-6 py-3 font-semibold text-white hover:bg-green-900">
                  {isCreating ? "Save New Member" : "Save Member"}
                </button>

                {isCreating && (
                  <button
                    type="button"
                    onClick={cancelNewMember}
                    className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {status && (
                <p
                  className={`mt-3 text-sm font-semibold ${
                    status.toLowerCase().includes("error") ||
                    status.toLowerCase().includes("invalid")
                      ? "text-red-700"
                      : "text-green-800"
                  }`}
                >
                  {status}
                </p>
              )}
            </form>
          ) : (
            <div className="rounded-2xl bg-white p-6 shadow">
              <p>No members found. Click Add Member to create one.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [members, setMembers] = useState([]); const [query, setQuery] = useState(""); const [selectedMember, setSelectedMember] = useState(null); const [joinForm, setJoinForm] = useState(emptyJoinForm); const [joinStatus, setJoinStatus] = useState(""); const [page, setPage] = useState(() => window.location.pathname === "/admin" ? "admin" : "site"); const [session, setSession] = useState(null); const [loadingMembers, setLoadingMembers] = useState(true);
  async function loadMembers() { setLoadingMembers(true); const { data, error } = await supabase.from("members").select("*").order("display_order", { ascending: true }).order("name", { ascending: true }); if (error) { console.error(error); setMembers([]); } else setMembers(data || []); setLoadingMembers(false); }
  useEffect(() => { loadMembers(); supabase.auth.getSession().then(({ data }) => setSession(data.session)); const { data: sub } = supabase.auth.onAuthStateChange((_event, currentSession) => setSession(currentSession)); return () => sub.subscription.unsubscribe(); }, []);
  const filteredMembers = useMemo(() => { const value = query.toLowerCase(); return members.filter((m) => [m.name, m.parish, m.specialty, m.organization, m.title, m.certification].join(" ").toLowerCase().includes(value)); }, [members, query]);
  function scrollToMembers() { document.getElementById("members")?.scrollIntoView({ behavior: "smooth" }); }
  function scrollToJoin() { document.getElementById("join")?.scrollIntoView({ behavior: "smooth" }); }
  async function submitJoinForm(event) { event.preventDefault(); setJoinStatus("Submitting..."); try { const response = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: encodeFormData({ "form-name": "join-society", ...joinForm }) }); if (!response.ok) throw new Error("The form could not be submitted."); setJoinStatus("Thank you. Your membership inquiry was submitted."); setJoinForm(emptyJoinForm); } catch (error) { setJoinStatus(error.message); } }
  if (page === "admin" && !session) return <AdminLogin onBack={() => { window.history.pushState({}, "", "/"); setPage("site"); }} />;
  if (page === "admin") return <AdminPage members={members} onRefresh={loadMembers} onBack={() => { window.history.pushState({}, "", "/"); setPage("site"); }} onLogout={async () => { await supabase.auth.signOut(); setSession(null); }} />;
  return <div className="min-h-screen bg-slate-50 text-slate-900"><nav className="sticky top-0 z-40 border-b border-white/20 bg-green-950/95 px-6 py-3 text-white backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4"><div className="flex items-center gap-3"><img src={logo} alt="JSEE Logo" className="h-10 w-10 rounded-full bg-white object-contain p-1" /><span className="font-bold">JSEE</span></div><div className="hidden gap-5 text-sm font-semibold md:flex"><button onClick={scrollToMembers}>Members</button><button onClick={scrollToJoin}>Join</button><button onClick={() => { window.history.pushState({}, "", "/admin"); setPage("admin"); }}>Admin</button></div></div></nav><header className="bg-gradient-to-br from-emerald-900 via-green-800 to-lime-700 px-6 py-14 text-white shadow-lg"><div className="mx-auto max-w-7xl text-center"><div className="mb-6 flex justify-center"><img src={logo} alt="Jamaica Society of Energy Engineers Logo" className="h-28 w-28 rounded-full bg-white object-contain p-2 shadow-2xl ring-4 ring-lime-300/60 md:h-32 md:w-32" /></div><p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-lime-200">Professional Energy Leadership</p><h1 className="mb-4 text-4xl font-bold md:text-6xl">Jamaica Society of Energy Engineers</h1><p className="mx-auto max-w-3xl text-lg text-green-50 md:text-xl">A professional network of certified energy managers and engineers dedicated to improving energy efficiency, sustainability, and renewable energy development across Jamaica.</p><div className="mt-8 flex flex-wrap justify-center gap-4"><button onClick={scrollToJoin} className="rounded-2xl bg-white px-6 py-3 font-semibold text-green-900 shadow transition hover:scale-105">Join the Society</button><button onClick={scrollToMembers} className="rounded-2xl border border-white px-6 py-3 font-semibold transition hover:bg-white hover:text-green-900">View Members</button></div></div></header><section className="mx-auto grid max-w-6xl gap-6 px-6 py-16 md:grid-cols-3">{[["Mission","Promote energy efficiency, sustainable engineering practices, and renewable energy technologies throughout Jamaica."],["Vision","To become the leading energy engineering organization in the Caribbean supporting national energy transformation."],["Membership","Our society includes professional energy managers specializing in solar energy, industrial efficiency, sustainability, and energy audits."]].map(([title,text]) => <div key={title} className="rounded-2xl border-t-4 border-lime-500 bg-white p-6 shadow-md"><h2 className="mb-3 text-2xl font-bold text-green-900">{title}</h2><p className="text-slate-700">{text}</p></div>)}</section><section className="bg-green-800 px-6 py-14 text-white"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 text-center md:grid-cols-4">{[[String(members.length || 200),"Energy Managers"],["14","Parishes Served"],["50+","Projects Completed"],["100%","Sustainable Focus"]].map(([number,label]) => <div key={label} className="rounded-2xl bg-white/10 p-6"><h3 className="text-4xl font-bold text-lime-200">{number}</h3><p>{label}</p></div>)}</div></section><section id="members" className="mx-auto max-w-7xl px-6 py-16"><div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><div><h2 className="text-4xl font-bold text-green-950">Members Directory</h2><p className="mt-2 text-slate-600">Professional energy engineers and certified energy managers across Jamaica.</p></div><input type="text" placeholder="Search members..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-lime-500 md:w-80" /></div>{loadingMembers ? <p className="text-slate-600">Loading members...</p> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{filteredMembers.map((member) => <div key={member.id} className="rounded-2xl border border-green-100 bg-white p-5 shadow-md transition hover:shadow-xl"><div className="mb-4 flex items-center gap-4"><MemberAvatar member={member} size="small" /><div><h3 className="text-lg font-semibold text-green-950">{member.name}</h3><p className="text-slate-600">{member.parish}</p></div></div><span className="rounded-full bg-lime-100 px-3 py-1 text-sm font-medium text-green-900">{member.specialty}</span><button onClick={() => setSelectedMember(member)} className="mt-5 w-full rounded-xl bg-green-800 py-2 text-white transition hover:bg-green-900">View Profile</button></div>)}</div>}</section><section className="bg-white px-6 py-16"><div className="mx-auto max-w-6xl text-center"><h2 className="mb-10 text-4xl font-bold text-green-950">Core Services</h2><div className="grid gap-8 text-left md:grid-cols-3">{[["Energy Audits","Comprehensive building and industrial energy assessments to reduce operational costs and improve efficiency."],["Renewable Energy","Design and implementation support for solar PV systems and clean energy technologies."],["Training Programs","Workshops, seminars, and certification support for energy professionals and engineering students."]].map(([title,text]) => <div key={title} className="rounded-2xl border border-green-100 p-6 shadow-sm transition hover:shadow-md"><h3 className="mb-3 text-2xl font-semibold text-green-900">{title}</h3><p className="text-slate-700">{text}</p></div>)}</div></div></section><section id="join" className="bg-lime-50 px-6 py-16"><div className="mx-auto max-w-4xl"><div className="text-center"><h2 className="text-4xl font-bold text-green-950">Join the Society</h2><p className="mt-3 text-slate-600">Submit your information and the society will follow up about membership.</p></div><form name="join-society" method="POST" data-netlify="true" onSubmit={submitJoinForm} className="mt-8 rounded-3xl bg-white p-6 shadow-lg"><input type="hidden" name="form-name" value="join-society" /><div className="grid gap-4 md:grid-cols-2">{[["name","Full Name"],["email","Email"],["phone","Phone"],["organization","Organization"],["parish","Parish"],["specialty","Specialty"]].map(([field,label]) => <div key={field}><label className="mb-1 block text-sm font-semibold text-slate-600">{label}</label><input name={field} required={["name","email"].includes(field)} value={joinForm[field]} onChange={(e) => setJoinForm({ ...joinForm, [field]: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-lime-500" /></div>)}</div><div className="mt-4"><label className="mb-1 block text-sm font-semibold text-slate-600">Message</label><textarea name="message" rows="5" value={joinForm.message} onChange={(e) => setJoinForm({ ...joinForm, message: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-lime-500" /></div><button className="mt-6 rounded-xl bg-green-800 px-6 py-3 font-semibold text-white hover:bg-green-900">Submit Membership Inquiry</button>{joinStatus && <p className="mt-3 font-semibold text-green-900">{joinStatus}</p>}</form></div></section><section className="bg-slate-950 px-6 py-16 text-white"><div className="mx-auto max-w-4xl text-center"><img src={logo} alt="JSEE Logo" className="mx-auto mb-5 h-20 w-20 rounded-full bg-white object-contain p-2" /><h2 className="mb-4 text-4xl font-bold">Contact Us</h2><p className="mb-8 text-slate-300">Jamaica Society of Energy Engineers — building a sustainable energy future for Jamaica.</p><div className="grid gap-6 text-left md:grid-cols-3"><div className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><h3 className="mb-2 font-semibold text-lime-200">Office</h3><p>Kingston, Jamaica</p></div><div className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><h3 className="mb-2 font-semibold text-lime-200">Email</h3><p>info@jsee.org</p></div><div className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><h3 className="mb-2 font-semibold text-lime-200">Phone</h3><p>+1 (876) 382-6347</p></div></div></div></section><MemberProfileModal member={selectedMember} onClose={() => setSelectedMember(null)} /></div>;
}
