import { useState, useRef } from "react";

function RichTextEditor() {
    const [showList, setShowList] = useState(false);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const [savedRange, setSavedRange] = useState<Range | null>(null);
    const [mentionUsers] = useState([
        "Silver Surfer", "Galactus", "Dr. Doom", "Human Torch",
    ]);

    const [undoData, setUndoData] = useState<string[]>([]);
    const [redoData, setRedoData] = useState<string[]>([]);
    const editorRef = useRef<HTMLDivElement>(null);

    type Action = "bold" | "italic" | "underline" | "redo" | "undo"
    function handleAction(action: Action) {
        return function () {
            if (action === "bold") {
                bold();
            } else if (action === "italic") {
                italic();
            } else if (action === "underline") {
                underline();
            } else if (action === "undo") {
                undo();
            } else if (action === "redo") {
                redo();
            } else {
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

    preserveForUndo();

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

    preserveForUndo();

    if (alreadyItalic) {
        unwrapTag(range, ["I", "EM"]);
    } else {
        const italic = document.createElement("i");
        italic.appendChild(range.extractContents());
        range.insertNode(italic);
    }
}
function underline() {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    if (range.collapsed) return;

    const span = document.createElement("span");
    span.appendChild(range.cloneContents());

    const alreadyUnderline = span.querySelector("u");

    preserveForUndo();

    if (alreadyUnderline) {
        unwrapTag(range, ["U"]);
    } else {
        const underline = document.createElement("u");
        underline.appendChild(range.extractContents());
        range.insertNode(underline);
    }
}

    function preserveForUndo() {
        if (!editorRef.current) return;
        const currentHTML = editorRef.current.innerHTML;
        const prevUndoData = structuredClone(undoData);

        prevUndoData.push(currentHTML);

        setUndoData(prevUndoData);
    }

    function undo() {
        const prevUndoData = structuredClone(undoData);
        const prevRedoData = structuredClone(redoData);

        const mostRecentOne = prevUndoData.pop();
        if (!editorRef.current || !mostRecentOne) return;
        prevRedoData.push(editorRef.current.innerHTML);
        editorRef.current.innerHTML = mostRecentOne;

        setUndoData(prevUndoData);
        setRedoData(prevRedoData);
    }
    function redo() {
        const prevUndoData = structuredClone(undoData);
        const prevRedoData = structuredClone(redoData);

        const mostRecentOne = prevRedoData.pop();
        if (!editorRef.current) return;
        prevUndoData.push(editorRef.current.innerHTML);
        if (!editorRef.current || !mostRecentOne) return;

        editorRef.current.innerHTML = mostRecentOne;

        setUndoData(prevUndoData);
        setRedoData(prevRedoData);
    }

    const insertMention = (name: string) => {
        if (!savedRange) return;
        preserveForUndo();
        // ACT 1

        // Create the mention span (Prefer documentFragment)
        const mention = document.createElement("span");
        mention.textContent = `${name}`;
        mention.style.fontWeight = "bold";
        mention.style.color = "#0077cc";

        // this is imp. try without thiss.
        mention.contentEditable = "false";
        // Add a space *after* the mention to break out of formatting
        const space = document.createTextNode(" ");

        // ACT 2
        // Insert into DOM
        savedRange.deleteContents();
        savedRange.insertNode(space); // Insert space first (so it ends up after)
        savedRange.insertNode(mention); // Then insert the mention

        // ACT 3
        // Move caret after the space
        const newRange = document.createRange();
        newRange.setStartAfter(space);
        newRange.setEndAfter(space);

        // Act 4.a
        const sel = window.getSelection();
        if (!sel) return;
        sel.removeAllRanges();
        sel.addRange(newRange);

        // Act 4.b
        setShowList(false);
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "@") {
            // Write your code here
            const selection = window.getSelection();
            if (!selection || !editorRef.current) return;
            const range = selection.getRangeAt(0);

            const caretRect = range.getBoundingClientRect();
            const editorRect = editorRef.current.getBoundingClientRect();

            setDropdownPos({
                top: caretRect.bottom - editorRect.top,
                left: caretRect.left - editorRect.left,
            });
            setSavedRange(range);
            setShowList(true);
        }
    };

    return (
        <div className="rich-text-editor">
            <h6>Rich Text Editor</h6>
            <div className="toolbar">
                <button className="bold" onClick={handleAction("bold")}>
                    B
                </button>
                <button className="italic" onClick={handleAction("italic")}>
                    I
                </button>
                <button className="underline" onClick={handleAction("underline")}>
                    U
                </button>

                <button disabled={!undoData.length} onClick={handleAction("undo")}>
                    Undo
                </button>
                <button disabled={!redoData.length} onClick={handleAction("redo")}>
                    Redo
                </button>
            </div>
            <div
                onKeyUp={handleKeyUp}
                ref={editorRef}
                id="myElement"
                className="border text-black"
                contentEditable={true}
            ></div>
            {showList && (
                <ul
                    style={{
                        position: "absolute",
                        top: dropdownPos.top,
                        left: dropdownPos.left,
                        background: "white",
                        border: "1px solid gray",
                        listStyle: "none",
                        padding: 0,
                        margin: 0,
                        zIndex: 1000,
                        color: "black",
                    }}
                >
                    {mentionUsers.map((name) => (
                        <li
                            key={name}
                            onClick={() => insertMention(name)}
                            style={{ padding: "5px", cursor: "pointer" }}
                        >
                            @{name}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default RichTextEditor;