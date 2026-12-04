import React from "react";

type Props = {
  noteContent: string;
};

export const useMermaid = ({
  noteRenderedBody,
}: {
  noteRenderedBody?: string;
}) => {
  React.useEffect(() => {
    // @ts-ignore
    const mermaid = (window as any)._mermaid;
    if (mermaid) {
      mermaid.init();
    }
  }, [noteRenderedBody]);
};

export function DendronNote({ noteContent, ...rest }: Props) {
  useMermaid({ noteRenderedBody: noteContent });
  return <div dangerouslySetInnerHTML={{ __html: noteContent }} {...rest} />;
}
