export const runtime = 'nodejs';
import { prismaClient } from "@repo/db/client";

export default async function Home(): Promise<React.JSX.Element> {
  const user = await prismaClient.users.findFirst();
  return (
    <div>
      {user?.username}
      {user?.password}
      <br />
      <div>
        hi there
      </div>
    </div>
  );
}