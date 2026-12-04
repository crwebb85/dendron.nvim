import Head from "next/head";
import { useIFrameHeightAdjuster } from "../hooks/useIFrameHeightAdjuster";

interface IDendronRefProps {
  body: string;
}

export function DendronRef(props: IDendronRefProps) {
  useIFrameHeightAdjuster();
  const { body } = props;

  return (
    <div>
      <Head>
        <base target="_top" />
      </Head>
      {}
      <div dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
