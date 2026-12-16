import type { Metadata } from "next";
import type { FC } from "react";
import { PixelList } from "./_components/list";
import { Page } from "~/components/ui/page";
import { userCanManagePixels } from "~/domain/rules";
import { userService } from "~/infra";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Pixels" };

const PixelsPage: FC = async () => {
  const pixels = await userService.listPixels(await requireUser(userCanManagePixels));

  return (
    <Page
      title="Pixels"
      back={{
        href: "/admin",
        label: "Manage",
      }}
      description="Open a pixel to see and manage the points they were given."
    >
      <PixelList pixels={pixels} />
    </Page>
  );
};

export default PixelsPage;
