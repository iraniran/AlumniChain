import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "register", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "cohort", type: "string" }, { name: "userBio", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "vouch", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "verify", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getMember", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "cohort", type: "string" }, { name: "bio", type: "string" }, { name: "vouches", type: "uint256" }, { name: "verified", type: "bool" }, { name: "joinedAt", type: "uint256" }] }] },
  { name: "isMember", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "memberId", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "hasVouched", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalMembers", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#4ade80";

function MemberCard({ id, address, onVouch }: { id: bigint; address?: string; onVouch: (id: bigint) => void }) {
  const { data: member } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMember", args: [id] });
  const { data: vouched } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVouched", args: id !== undefined && address ? [id, address as `0x${string}`] : undefined, query: { enabled: !!address } });
  if (!member) return null;
  const m = member as any;
  const isMe = address && m.addr.toLowerCase() === address.toLowerCase();

  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 8, borderLeft: `3px solid ${m.verified ? ACCENT : "#334155"}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#e2e8f0", fontWeight: 700, fontSize: 14 }}>{m.name}</span>
          {m.verified && <span style={{ fontSize: 10, background: ACCENT + "22", color: ACCENT, padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>✓ Verified</span>}
          {isMe && <span style={{ fontSize: 10, color: "#64748b" }}>(you)</span>}
        </div>
        <span style={{ fontSize: 11, color: "#475569" }}>#{id.toString()}</span>
      </div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>🎓 {m.cohort}</div>
      {m.bio && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>{m.bio}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 11, color: "#64748b" }}>
          {shortAddr(m.addr)} • {m.vouches.toString()}/3 vouches • {formatDistanceToNow(Number(m.joinedAt))}
        </div>
        {!isMe && address && !vouched && !m.verified && (
          <button onClick={() => onVouch(id)} style={{ padding: "4px 12px", background: ACCENT + "22", color: ACCENT, border: "1px solid " + ACCENT + "44", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
            Vouch ✓
          </button>
        )}
        {vouched && <span style={{ fontSize: 11, color: ACCENT }}>✓ Vouched</span>}
      </div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"members" | "join">("members");
  const [name, setName] = useState("");
  const [cohort, setCohort] = useState("");
  const [bio, setBio] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalMembers" });
  const { data: isAlready } = useReadContract({ address: ADDR, abi: ABI, functionName: "isMember", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setName(""); setCohort(""); setBio(""); setTxHash(undefined); setTab("members"); } }, [isSuccess]);

  const totalNum = Number(total ?? 0);
  const memberIds = Array.from({ length: totalNum }, (_, i) => BigInt(i));

  const doVouch = (id: bigint) => {
    writeContract({ address: ADDR, abi: ABI, functionName: "vouch", args: [id] }, { onSuccess: h => setTxHash(h) });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🎓 AlumniChain</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalNum} alumni registered</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["members", "join"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "members" ? "🎓 Members" : "Join Alumni"}
            </button>
          ))}
        </div>

        {tab === "members" && (
          memberIds.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No members yet. Be the first alumni!</div> :
            memberIds.slice().reverse().map(id => <MemberCard key={id.toString()} id={id} address={address} onVouch={doVouch} />)
        )}

        {tab === "join" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> :
              isAlready ? <div style={{ textAlign: "center", color: ACCENT, padding: 24, fontSize: 16, fontWeight: 700 }}>✅ You are already a member!</div> : (
                <>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 14 }}>Register as an alumni. Get vouched by 3 members to become verified.</div>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                  <input value={cohort} onChange={e => setCohort(e.target.value)} placeholder="Cohort / Year (e.g. 2023, Batch 4)..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                  <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Short bio..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register", args: [name, cohort, bio] }, { onSuccess: h => setTxHash(h) })} disabled={!name || !cohort || isPending} style={{ width: "100%", padding: 12, background: name && cohort ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: name && cohort ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                    {isPending ? "Joining..." : isSuccess ? "✅ Welcome Alumni!" : "🎓 Join Alumni"}
                  </button>
                </>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
