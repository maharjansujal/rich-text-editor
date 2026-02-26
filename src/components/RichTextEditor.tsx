import { useRef } from "react";

function RichTextEditor() {
    const editorRef = useRef<HTMLDivElement>(null);

    type Action = "bold" | "italic" | "underline"
    function handleAction(action: Action) {
        return function () {
            if (action === "bold") {
                bold();
            } else if (action === "italic") {
                italic();
            }else {
                console.log("No Action");
            }
        };
    }

    function unwrapTag(range: Range, tagNames: string[]) {
        const contents = range.extractContents();

        const walker = document.createTreeWalker(
            contents,
            NodeFilter.SHOW_ELEMENT,
            {
                acceptNode: (node) => {
                    return tagNames.includes(node.nodeName)
                        ? NodeFilter.FILTER_ACCEPT
                        : NodeFilter.FILTER_SKIP;
                },
            }
        );

        let node;
        while ((node = walker.nextNode())) {
            const parent = node.parentNode;
            if (!parent) continue;

            while (node.firstChild) {
                parent.insertBefore(node.firstChild, node);
            }
            parent.removeChild(node);
        }

        range.insertNode(contents);
    }

    function bold() {
        const selection = window.getSelection();
        if (!selection || !selection.rangeCount) return;

        const range = selection.getRangeAt(0);
        if (range.collapsed) return;

        const span = document.createElement("span");
        span.appendChild(range.cloneContents());

        const alreadyBold = span.querySelector("strong, b");


        if (alreadyBold) {
            unwrapTag(range, ["STRONG", "B"]);
        } else {
            const strong = document.createElement("strong");
            strong.appendChild(range.extractContents());
            range.insertNode(strong);
        }
    }

    function italic() {
        const selection = window.getSelection();
        if (!selection || !selection.rangeCount) return;

        const range = selection.getRangeAt(0);
        if (range.collapsed) return;

        const span = document.createElement("span");
        span.appendChild(range.cloneContents());

        const alreadyItalic = span.querySelector("i, em");

        if (alreadyItalic) {
            unwrapTag(range, ["I", "EM"]);
        } else {
            const italic = document.createElement("i");
            italic.appendChild(range.extractContents());
            range.insertNode(italic);
        }
    }

    return (
        <div className="rich-text-editor">
            <h6>Rich Text Editor</h6>
            <div className="toolbar">
                <button className="p-4 bg-black text-white font-bold" onClick={handleAction("bold")}>
                    B
                </button>
                <button className="p-4 bg-black text-white italic" onClick={handleAction("italic")}>
                    I
                </button>
            </div>
            <div
                ref={editorRef}
                id="myElement"
                className="border text-black"
                contentEditable={true}
            ></div>
        </div>
    );
}

export default RichTextEditor;