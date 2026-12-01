
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    const [creator] = await ethers.getSigners();

    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress
    );

    const lostFunds = await focusFund.lostFunds(creator.address);

    console.log("Creator:", creator.address);
    console.log(
        "Lost funds:",
        ethers.formatEther(lostFunds),
        "ETH"
    );
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
