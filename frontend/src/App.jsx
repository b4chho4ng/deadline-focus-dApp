import {
  BrowserProvider,
  Contract,
  formatEther,
  parseEther,
  isAddress
} from "ethers";
import { useEffect, useState } from "react";
import FocusFundArtifact from "./abi/FocusFund.json";
import './App.css'

const CONTRACT_ADDRESS = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

function App() {
  const [account, setAccount] = useState(null)
  const [isSepolia, setIsSepolia] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState('Dashboard')
  const [charityPool, setCharityPool] = useState("0");
  const [lostFunds, setLostFunds] = useState("0");
  const [challengeCount, setChallengeCount] = useState(0);
  const [charityActive, setCharityActive] = useState(false);
  const [loadingContractData, setLoadingContractData] = useState(false);
  const [challenges, setChallenges] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [verifier, setVerifier] = useState("");
  const [deadline, setDeadline] = useState("");
  const [deposit, setDeposit] = useState("");
  const [creatingChallenge, setCreatingChallenge] = useState(false);
  const [transactionMessage, setTransactionMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [evidenceInputs, setEvidenceInputs] = useState({});

  useEffect(() => {
    async function loadContractData() {
      if (!account || !isSepolia || !window.ethereum) {
        return;
      }

      try {
        setLoadingContractData(true);

        const provider = new BrowserProvider(window.ethereum);

        const contract = new Contract(
          CONTRACT_ADDRESS,
          FocusFundArtifact.abi,
          provider
        );

        const [
          pool,
          userLostFunds,
          nextId,
          eventActive
        ] = await Promise.all([
          contract.charityPool(),
          contract.lostFunds(account),
          contract.nextChallengeId(),
          contract.charityEventActive()
        ]);

        setCharityPool(formatEther(pool));
        setLostFunds(formatEther(userLostFunds));
        setChallengeCount(Number(nextId));
        setCharityActive(eventActive);

        // Retrieve every challenge from the contract
        const totalChallenges = Number(nextId);

        const allChallenges = await Promise.all(
          Array.from(
            { length: totalChallenges },
            (_, index) => contract.challenges(index)
          )
        );

        // Convert the contract data into objects for React
        const formattedChallenges = allChallenges.map((challenge, index) => ({
          id: index,
          title: challenge.title,
          description: challenge.description,
          creator: challenge.creator,
          verifier: challenge.verifier,
          deposit: formatEther(challenge.deposit),
          deadline: new Date(Number(challenge.deadline) * 1000).toLocaleString(),
          status: ["Active", "Submitted", "Approved", "Rejected", "Expired"][
            Number(challenge.status)
          ],
          evidence: challenge.evidence,
          reviewDeadline: new Date(
            Number(challenge.reviewDeadline) * 1000
          ).toLocaleString()
        }));

        // Only display challenges created by the connected wallet
        const myChallenges = formattedChallenges.filter(
          challenge => challenge.creator.toLowerCase() === account.toLowerCase()
        );

        setChallenges(myChallenges);

      } catch (error) {
        console.error("Failed to load contract data:", error);
      } finally {
        setLoadingContractData(false);
      }
    }

    loadContractData();

  }, [account, isSepolia, refreshKey]);

  async function connectWallet() {
    setError('')

    try {
      if (!window.ethereum) {
        setError('MetaMask is not installed. Please install it first.')
        return
      }

      const provider = new BrowserProvider(window.ethereum)

      const accounts = await provider.send('eth_requestAccounts', [])
      const network = await provider.getNetwork()

      setAccount(accounts[0])
      setIsSepolia(network.chainId === 11155111n)

    } catch (err) {
      console.error(err)
      setError('Wallet connection failed. Please try again.')
    }
  }

  async function createChallenge(event) {
    event.preventDefault();

    setTransactionMessage("");

    // Basic validation
    if (!title.trim() || !description.trim()) {
      setTransactionMessage("Please enter a title and description.");
      return;
    }

    if (!isAddress(verifier)) {
      setTransactionMessage("Please enter a valid verifier address.");
      return;
    }

    if (!deadline || new Date(deadline).getTime() <= Date.now()) {
      setTransactionMessage("Please choose a future deadline.");
      return;
    }

    if (!deposit || Number(deposit) <= 0) {
      setTransactionMessage("Please enter a valid ETH deposit.");
      return;
    }

    try {
      setCreatingChallenge(true);
      setTransactionMessage("Please confirm the transaction in MetaMask...");

      // Connect to MetaMask
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Connect to FocusFund using the user's wallet
      const contract = new Contract(
        CONTRACT_ADDRESS,
        FocusFundArtifact.abi,
        signer
      );

      // Convert the deadline into a Unix timestamp
      const deadlineTimestamp = Math.floor(
        new Date(deadline).getTime() / 1000
      );

      // Send the transaction
      const tx = await contract.createChallenge(
        title.trim(),
        description.trim(),
        verifier,
        deadlineTimestamp,
        {
          value: parseEther(deposit)
        }
      );

      setTransactionMessage("Transaction submitted. Waiting for confirmation...");

      // Wait until the blockchain confirms it
      await tx.wait();

      setTransactionMessage("Challenge created successfully!");

      // Clear the form
      setTitle("");
      setDescription("");
      setVerifier("");
      setDeadline("");
      setDeposit("");

      // Reload blockchain data
      setRefreshKey(previous => previous + 1);

    } catch (error) {
      console.error("Challenge creation failed:", error);

      setTransactionMessage(
        error.shortMessage || error.reason || "Transaction failed. Check the console."
      );
    } finally {
      setCreatingChallenge(false);
    }
  }

  async function submitEvidence(challengeId, evidenceURL) {
    if (!evidenceURL.trim()) {
      setTransactionMessage("Please enter an evidence URL.");
      return;
    }

    try {
      setTransactionMessage("Please confirm the transaction in MetaMask...");

      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new Contract(
        CONTRACT_ADDRESS,
        FocusFundArtifact.abi,
        signer
      );

      const tx = await contract.submitEvidence(
        challengeId,
        evidenceURL.trim()
      );

      setTransactionMessage("Evidence submitted. Waiting for confirmation...");
      await tx.wait();

      setTransactionMessage("Evidence submitted successfully!");

      setRefreshKey(previous => previous + 1);
    } catch (error) {
      console.error("Evidence submission failed:", error);
      setTransactionMessage(
        error.shortMessage || error.reason || "Evidence submission failed."
      );
    }
  }

  function disconnectWallet() {
    // This only clears the app's connection display.
    // It does not disconnect MetaMask itself.
    setAccount(null)
    setIsSepolia(false)
    setPage('Dashboard')
  }

  const shortAddress = account
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : ''

  if (!account) {
    return (
      <div className="welcome-page">
        <header className="welcome-header">
          <div className="brand">FocusFund</div>
          <span className="network-label">Sepolia Testnet</span>
        </header>

        <main className="welcome-content">
          <span className="eyebrow">YOUR FOCUS. YOUR COMMITMENT.</span>

          <h1>
            Take control of your <span>focus.</span>
          </h1>

          <p className="welcome-description">
            Set personal goals, commit ETH, and hold yourself accountable.
            Complete your challenges to get your deposit back.
          </p>

          <button className="primary-button" onClick={connectWallet}>
            Connect Wallet
          </button>

          {error && <p className="error-message">{error}</p>}

          <p className="disclaimer">
            FocusFund helps users stay accountable and contribute forfeited
            funds to charity.
          </p>
        </main>

        <footer className="welcome-footer">
          Built on Ethereum
        </footer>
      </div>
    )
  }

  return (
    <div className="app-layout">

      <aside className="sidebar">
        <div className="brand sidebar-brand">FocusFund</div>

        <div className="sidebar-section">
          <p className="sidebar-heading">MENU</p>

          {['Dashboard', 'Challenges', 'Charity', 'Settings'].map(item => (
            <button
              key={item}
              className={`nav-item ${page === item ? 'active' : ''}`}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="wallet-small">
            <span className="status-dot"></span>
            <div>
              <p>Connected wallet</p>
              <strong>{shortAddress}</strong>
            </div>
          </div>

          <button className="disconnect-button" onClick={disconnectWallet}>
            Clear connection
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="topbar-label">FOCUSFUND / {page.toUpperCase()}</p>
            <h1>{page}</h1>
          </div>

          <div className="topbar-wallet">
            <span className={`status-dot ${isSepolia ? '' : 'warning-dot'}`}></span>
            <span>{isSepolia ? 'Sepolia' : 'Wrong network'}</span>
            <strong>{shortAddress}</strong>
          </div>
        </header>

        {!isSepolia && (
          <div className="warning-banner">
            Please switch MetaMask to the Sepolia test network.
            Contract interactions will require Sepolia.
          </div>
        )}

        {page === 'Dashboard' && (
          <section>
            <div className="page-intro">
              <h2>Stay focused. Stay accountable.</h2>
              <p>Here's an overview of your FocusFund activity.</p>
            </div>

            
            <div className="stats-grid">
              <StatCard
                title="Active Challenges"
                value={challengeCount}
                description="Total challenges created"
              />
              <StatCard
                title="Lost Funds"
                value={`${Number(lostFunds).toFixed(4)} ETH`}
                description="Forfeited challenge deposits"
              />
              <StatCard
                title="Charity Pool"
                value={`${Number(charityPool).toFixed(4)} ETH`}
                description="Shared community contributions"
              />
            </div>


            <div className="content-card">
              <div>
                <h3>Your challenges</h3>
                <p>Your challenge information will appear here.</p>
              </div>
              <button
                className="secondary-button"
                onClick={() => setPage('Challenges')}
              >
                View challenges
              </button>
            </div>

            <p className="integration-note">
              {loadingContractData
                ? "Loading data from the blockchain..."
                : "Dashboard data is connected to the FocusFund smart contract."}
            </p>
          </section>
        )}

        
        {page === 'Challenges' && (
          <section>
            <div className="page-intro">
              <h2>Your commitments</h2>
              <p>Create challenges and prove that you've completed them.</p>
            </div>

            <div className="content-card challenge-create-card">
              <h3>Create a new challenge</h3>

              <form onSubmit={createChallenge} className="challenge-form">
                <label>
                  Challenge title
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Study Java for 2 hours"
                    required
                  />
                </label>

                <label>
                  Description
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe what you want to accomplish..."
                    required
                  />
                </label>

                <label>
                  Verifier wallet address
                  <input
                    type="text"
                    value={verifier}
                    onChange={e => setVerifier(e.target.value)}
                    placeholder="0x..."
                    required
                  />
                </label>

                <label>
                  Deadline
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={e => setDeadline(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    required
                  />
                </label>

                <label>
                  ETH deposit
                  <input
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    value={deposit}
                    onChange={e => setDeposit(e.target.value)}
                    placeholder="0.001"
                    required
                  />
                </label>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={creatingChallenge || !isSepolia}
                >
                  {creatingChallenge ? "Creating..." : "Create Challenge"}
                </button>
              </form>

              {transactionMessage && (
                <p className="integration-note">{transactionMessage}</p>
              )}
            </div>


            {challenges.length === 0 ? (
              <div className="content-card empty-state">
                <h3>No challenges yet</h3>
                <p>
                  Your challenges will appear here once you create one.
                </p>
              </div>
            ) : (
              <div className="challenges-list">
                {challenges.map(challenge => (
                  <div className="content-card" key={challenge.id}>
                    <h3>{challenge.title}</h3>
                    <p>{challenge.description}</p>

                    <p><strong>Challenge ID:</strong> {challenge.id}</p>
                    <p><strong>Deposit:</strong> {challenge.deposit} ETH</p>
                    <p><strong>Deadline:</strong> {challenge.deadline}</p>
                    <p><strong>Status:</strong> {challenge.status}</p>
                    <p><strong>Verifier:</strong> {challenge.verifier}</p>

                    {challenge.status === "Active" && (
                      <form
                        className="evidence-form"
                        onSubmit={event => {
                          event.preventDefault();
                          submitEvidence(challenge.id, evidenceInputs[challenge.id] || "");
                        }}
                      >
                        <label>
                          Evidence URL
                          <input
                            type="url"
                            placeholder="https://example.com/my-evidence"
                            value={evidenceInputs[challenge.id] || ""}
                            onChange={event =>
                              setEvidenceInputs(previous => ({
                                ...previous,
                                [challenge.id]: event.target.value
                              }))
                            }
                            required
                          />
                        </label>

                        <button type="submit">Submit Evidence</button>
                      </form>
                    )}

                    {challenge.evidence && (
                      <p>
                        <strong>Evidence:</strong>{" "}
                        <a href={challenge.evidence} target="_blank" rel="noreferrer">
                          View evidence
                        </a>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

          <section>
            <div className="page-intro">
              <h2>Your commitments</h2>
              <p>Create challenges and prove that you've completed them.</p>
            </div>

            <div className="content-card empty-state">
              <h3>Challenge management</h3>
              <p>
                Your challenges and their statuses will appear here once
                contract integration is complete.
              </p>
              <button className="primary-button" disabled>
                Create Challenge
              </button>
              <span className="coming-soon">Smart contract integration pending</span>
            </div>
          </section>  

        {page === 'Charity' && (
          <section>
            <div className="page-intro">
              <h2>Make your lost funds count.</h2>
              <p>Contribute forfeited funds to the shared charity pool.</p>
            </div>

            <div className="stats-grid charity-grid">
              <StatCard
                title="Your Lost Funds"
                value="— ETH"
                description="Available to contribute"
              />
              <StatCard
                title="Shared Charity Pool"
                value="— ETH"
                description="Community contributions"
              />
            </div>

            <div className="content-card empty-state">
              <h3>Charity contributions</h3>
              <p>
                You'll be able to contribute your lost funds during an active
                charity event.
              </p>
              <button className="primary-button" disabled>
                Contribute to Charity
              </button>
              <span className="coming-soon">Smart contract integration pending</span>
            </div>
          </section>
        )}

        {page === 'Settings' && (
          <section>
            <div className="page-intro">
              <h2>Wallet settings</h2>
              <p>Information about your connected wallet.</p>
            </div>

            <div className="content-card settings-card">
              <div>
                <span className="setting-label">Wallet address</span>
                <strong className="address-text">{account}</strong>
              </div>

              <div>
                <span className="setting-label">Network</span>
                <strong>{isSepolia ? 'Sepolia Testnet' : 'Incorrect network'}</strong>
              </div>

              <button className="secondary-button" onClick={connectWallet}>
                Refresh wallet connection
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

function StatCard({ title, value, description }) {
  return (
    <div className="stat-card">
      <p className="stat-title">{title}</p>
      <h2>{value}</h2>
      <p className="stat-description">{description}</p>
    </div>
  )
}

export default App
