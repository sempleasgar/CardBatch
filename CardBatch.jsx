#target photoshop
// CardBatch | MIT | ExtendScript ES3
(function () {
    function trim(s) { return s.replace(/^\s+|\s+$/g, ""); }
    function csv(s) {
        s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
        var rows = [], row = [], field = "", quoted = false, closed = false;
        for (var i = 0; i <= s.length; i++) {
            var c = i === s.length ? "\n" : s.charAt(i);
            if (quoted) {
                if (c !== '"') field += c;
                else if (s.charAt(i+1) === '"') { field += '"'; i++; }
                else { quoted = false; closed = true; }
            } else if (c === "," || c === "\n") {
                row.push(trim(field)); field = ""; closed = false;
                if (c === "\n") {
                    if (row.length > 1 || row[0]) rows.push(row);
                    row = [];
                }
            } else if (closed) throw Error("Unexpected character after closing quote.");
            else if (c === '"') {
                if (field.length) throw Error("Unexpected quote in CSV.");
                quoted = true;
            } else field += c;
        }
        if (quoted) throw Error("Unclosed quote in CSV.");
        return rows;
    }
    var keys = ["Name", "Designation", "Phone", "Email"];
    function records(s) {
        var rows = csv(s), result = [], order = [];
        if (rows.length < 2) throw Error("Include headers and at least one staff row.");
        if (rows[0].length !== keys.length) throw Error("Use four columns: " + keys.join(", "));
        for (var j = 0; j < keys.length; j++) {
            for (var k = 0; k < keys.length; k++)
                if (keys[j].toLowerCase() === rows[0][k].toLowerCase()) order[j] = k;
            if (order[j] === undefined) throw Error("Missing column: " + keys[j]);
        }
        for (var i = 1; i < rows.length; i++) {
            var r = [];
            if (rows[i].length !== keys.length) throw Error("Column count in record " + i);
            for (j = 0; j < keys.length; j++) {
                var value = rows[i][order[j]];
                if (!value || /[\x00-\x1f]/.test(value)) throw Error("Check " + keys[j] + " in record " + i);
                r.push(value);
            }
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r[3])) throw Error("Check email in record " + i);
            result.push(r);
        }
        return result;
    }
    function stem(i, name) {
        return (i < 10 ? "0" : "") + i + "-" +
            (name.replace(/[\\\/:*?"<>|%#]/g, "_").slice(0,60).replace(/[. ]+$/, "") || "Card");
    }
    function fields(doc) {
        var found = [];
        function walk(parent, blocked) {
            for (var i = 0; i < parent.layers.length; i++) {
                var l = parent.layers[i], unavailable = blocked || !l.visible || l.allLocked;
                if (l.typename === "LayerSet") walk(l, unavailable);
                else for (var j = 0; j < keys.length; j++) {
                    if (l.name !== keys[j]) continue;
                    if (found[j]) throw Error("Duplicate layer: " + keys[j]);
                    if (unavailable || l.kind !== LayerKind.TEXT)
                        throw Error("Use a visible, unlocked text layer: " + keys[j]);
                    found[j] = l;
                }
            }
        }
        walk(doc, false);
        for (var j = 0; j < keys.length; j++)
            if (!found[j]) throw Error("Missing text layer: " + keys[j]);
        return found;
    }
    function read(f) {
        f.encoding = "UTF-8";
        if (!f.open("r")) throw Error("Cannot read CSV.");
        try { return f.read(); } finally { f.close(); }
    }
    function batch() {
        if (!app.documents.length) throw Error("Open a layered template first. Try DemoCard.jsx.");
        var source = app.activeDocument;
        fields(source);
        var file = File.openDialog("Choose UTF-8 staff CSV");
        if (!file) return;
        var data = records(read(file));
        var out = Folder.selectDialog("Choose destination for a new CardBatch folder");
        if (!out) return;
        if (!confirm("Template: " + source.name + "\nCards: " + data.length +
            "\nDestination: " + out.fsName + "\nExport PSD and PDF copies?")) return;
        var root = new Folder(out.fullName + "/CardBatch-" + new Date().getTime());
        if (root.exists || !root.create()) throw Error("Cannot create a fresh output folder.");
        var done = 0, errors = [], old = app.displayDialogs;
        try {
            app.displayDialogs = DialogModes.NO;
            for (var i = 0; i < data.length; i++) {
                var id = stem(i+1, data[i][0]), copy = null;
                try {
                    var folder = new Folder(root.fullName + "/" + id);
                    if (folder.exists || !folder.create()) throw Error("Cannot create destination.");
                    app.activeDocument = source;
                    copy = source.duplicate(id, false);
                    app.activeDocument = copy;
                    var targets = fields(copy);
                    for (var j = 0; j < keys.length; j++) {
                        targets[j].textItem.contents = data[i][j];
                        targets[j].name = keys[j];
                    }
                    var base = folder.fullName + "/" + id;
                    var psd = new PhotoshopSaveOptions();
                    psd.layers = true; psd.embedColorProfile = true;
                    copy.saveAs(new File(base+".psd"), psd, true, Extension.LOWERCASE);
                    copy.flatten();
                    var pdf = new PDFSaveOptions();
                    pdf.preserveEditing = false; pdf.embedColorProfile = true;
                    copy.saveAs(new File(base+".pdf"), pdf, true, Extension.LOWERCASE);
                    done++;
                } catch (e) { errors.push("Record " + (i+1) + ": " + e.message); }
                finally { if (copy) copy.close(SaveOptions.DONOTSAVECHANGES); }
            }
        } finally { app.displayDialogs = old; app.activeDocument = source; }
        var summary = done + "/" + data.length + " complete. Review text fit and PDF settings.\n" +
            root.fsName + "\n" + errors.join("\n");
        var report = new File(root.fullName + "/report.txt");
        report.encoding = "UTF-8";
        if (report.open("w")) { report.write(summary); report.close(); }
        alert(summary);
    }
    try { batch(); } catch (e) { alert("CardBatch: " + e.message); }
}());
