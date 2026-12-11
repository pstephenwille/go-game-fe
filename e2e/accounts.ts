import { randomUUID } from "node:crypto";
import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { deleteRecordsOf } from "./test-records.ts";

const REGION = "us-east-1";
const USER_POOL_PARAMETER = "/go-game/dev/players/user-pool-id";
const cognito = new CognitoIdentityProviderClient({ region: REGION });

export interface Account {
  cognitoUserId: string;
  email: string;
  password: string;
}

export async function findUserPool(): Promise<string> {
  const { Parameter } = await new SSMClient({ region: REGION }).send(
    new GetParameterCommand({ Name: USER_POOL_PARAMETER }),
  );
  if (!Parameter?.Value) throw new Error(`${USER_POOL_PARAMETER} is not set`);
  return Parameter.Value;
}

/** Skips sign-up, whose emailed code a test can't read. */
export async function createAccount(UserPoolId: string): Promise<Account> {
  const email = `${randomUUID()}@example.com`;
  const password = `Aa1!${randomUUID()}`;
  const account = { UserPoolId, Username: email };
  const { User } = await cognito.send(
    new AdminCreateUserCommand({
      ...account,
      MessageAction: "SUPPRESS",
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "email_verified", Value: "true" },
      ],
    }),
  );
  const cognitoUserId = User?.Username;
  if (!cognitoUserId) throw new Error("Cognito created no account");
  await cognito.send(
    new AdminSetUserPasswordCommand({
      ...account,
      Password: password,
      Permanent: true,
    }),
  );
  return { cognitoUserId, email, password };
}

export async function deleteAccount(
  UserPoolId: string,
  { cognitoUserId, email }: Account,
): Promise<void> {
  await cognito.send(
    new AdminDeleteUserCommand({ UserPoolId, Username: email }),
  );
  await deleteRecordsOf(cognitoUserId);
}
