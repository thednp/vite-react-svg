declare module "*.svg?react" {
  import type { FC, SVGProps } from "react";
  type SVGComponentProps = Omit<SVGProps<SVGElement>, "width" | "height"> & {
    width?: SVGProps<SVGElement>["width"] | null;
    height?: SVGProps<SVGElement>["height"] | null;
  };
  const content: FC<SVGComponentProps>;
  export default content;
}
