import { redirect } from "next/navigation";
import type { FC } from "react";
import { userCanSubmitProof } from "~/domain/rules";
import { requireUser } from "~/lib/user";

const ProofsPage: FC = async () => {
  const user = await requireUser(userCanSubmitProof);

  redirect(`/users/${user.id}#proofs`);
};

export default ProofsPage;
