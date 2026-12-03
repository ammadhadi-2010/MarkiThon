function invCrockeryFieldsMarkup() {
    return `
                    <div id="invCrockeryWrap" hidden>
                        <div class="grid-2">
                            <div class="field"><label>Pack type</label>
                                <select id="invPackType" name="invPackType" autocomplete="off">
                                    <option>Piece</option>
                                    <option>Set</option>
                                    <option>Dozen</option>
                                    <option>Carton</option>
                                </select></div>
                            <div class="field"><label>Pieces per set</label>
                                <input id="invPiecesPerSet" name="invPiecesPerSet" type="number" min="0" step="1"
                                    placeholder="Optional" autocomplete="off"></div>
                        </div>
                        <div class="field"><label>Material</label>
                            <select id="invCrockeryMaterial" name="invCrockeryMaterial" autocomplete="off">
                                <option>Bone China</option>
                                <option>Melamine</option>
                                <option>Stainless Steel</option>
                                <option>Glass</option>
                                <option>Ceramic</option>
                            </select></div>
                        <div class="grid-2">
                            <div class="field"><label>Recorded breakage</label>
                                <input id="invBreakageTotal" name="invBreakageTotal" readonly value="0" autocomplete="off"></div>
                            <div class="field"><label>Add breakage now</label>
                                <input id="invBreakageAdd" name="invBreakageAdd" type="number" min="0" step="1"
                                    value="0" placeholder="0" autocomplete="off"></div>
                        </div>
                        <p class="wl-hint">Breakage reduces sellable stock. Fabric stock-in and POS stay unchanged for other categories.</p>
                    </div>`;
}
