import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployed = await deploy("EncryptedTip", {
    from: deployer,
    log: true,
  });

  console.log(`EncryptedTip contract deployed at: ${deployed.address}`);
  console.log(`Network: ${hre.network.name}`);
};
export default func;
func.id = "deploy_encrypted_tip"; // id required to prevent reexecution
func.tags = ["EncryptedTip"];


