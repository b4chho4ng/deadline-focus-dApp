
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    const verifierAddress = "0x8d0B75D2532baF822D3df43D4A8c0db7A6E30288";

    // Get the creator wallet (Account 1)
    const [creator] = await ethers.getSigners();

    // Connect to the deployed contract
    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress,
        creator
    );

    // Get the latest block timestamp
    const latestBlock = await ethers.provider.getBlock("latest");

    if (!latestBlock) {
        throw new Error("Could not retrieve latest block");
    }

    // Set deadline to 24 hours from now
    const deadline = latestBlock.timestamp + 24 * 60 * 60;

    // Set deposit to 0.001 ETH
    const deposit = ethers.parseEther("0.001");

    console.log("Creating challenge...");
    console.log("Creator:", creator.address);
    console.log("Verifier:", verifierAddress);
    console.log("Deposit:", ethers.formatEther(deposit), "ETH");

    // Send the transaction
    const tx = await focusFund.createChallenge(
        "Complete a Java programming exercise",
        "Finish one Java programming exercise",
        verifierAddress,
        deadline,
        { value: deposit }
    );

    console.log("Transaction hash:", tx.hash);

    // Wait until the transaction is confirmed
    const receipt = await tx.wait();

    console.log("Transaction confirmed!");
    console.log("Block number:", receipt?.blockNumber);

    // Read the updated challenge counter
    const nextId = await focusFund.nextChallengeId();

    console.log("Next challenge ID:", nextId.toString());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
