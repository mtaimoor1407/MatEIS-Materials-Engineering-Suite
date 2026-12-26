"use client";

import React from "react";
import { Document, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { Equilibrium, PhaseDiagram } from "@/lib/science/phase/diagram";
import type { Microstructure } from "@/lib/science/phase/microstructure";
import type { PerformanceIndex, RankedMaterial } from "@/lib/science/selection/indices";
import { formula } from "@/lib/science/selection/indices";
import type { RateResult, TafelFit } from "@/lib/science/corrosion/rates";
import type { GalvanicAssessment } from "@/lib/science/corrosion/emf";
import type { AnodeDesign, Recommendation } from "@/lib/science/corrosion/protection";
import { g } from "@/lib/science/format";
import { downloadBlob } from "@/lib/charts/math";
import { SITE_CONFIG } from "@/lib/config";

const styles = StyleSheet.create({
  page: { padding: 36, fontFamily: "Helvetica", fontSize: 10, color: "#0f1a2b" },
  header: { borderBottom: "2pt solid #c9873a", paddingBottom: 10, marginBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  brand: { fontSize: 18, fontWeight: "bold", color: "#0a0f1a" },
  title: { fontSize: 13, fontWeight: "bold", color: "#0f1a2b", marginTop: 2 },
  meta: { fontSize: 8, color: "#5d6e87" },
  sectionTitle: { fontSize: 11, fontWeight: "bold", marginTop: 12, marginBottom: 6, color: "#0a0f1a" },
  p: { fontSize: 9.5, lineHeight: 1.45, color: "#334155", marginBottom: 5 },
  formulaBox: { backgroundColor: "#f0f3f9", borderLeft: "3pt solid #c9873a", padding: 8, marginTop: 4, marginBottom: 8 },
  tableHeader: { flexDirection: "row", backgroundColor: "#0f1a2b", color: "#ffffff", paddingVertical: 5, paddingHorizontal: 6, fontSize: 8.5, fontWeight: "bold" },
  tableRow: { flexDirection: "row", borderBottom: "0.5pt solid #dce3ee", paddingVertical: 4, paddingHorizontal: 6, fontSize: 8.5 },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, borderTop: "0.5pt solid #dce3ee", paddingTop: 6, fontSize: 7.5, color: "#5d6e87", flexDirection: "row", justifyContent: "space-between" },
  card: { border: "0.75pt solid #dce3ee", borderRadius: 4, padding: 8, marginBottom: 6 },
  img: { width: "100%", maxHeight: 280, objectFit: "contain", marginBottom: 10, border: "0.5pt solid #dce3ee" },
});

function Footer() {
  return (
    <View style={styles.footer} fixed>
      <Text>{SITE_CONFIG.disclaimers.textbook}</Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
    </View>
  );
}

export async function downloadPhasePdf(args: {
  diagram: PhaseDiagram;
  equilibrium: Equilibrium;
  micro: Microstructure;
  diagramPngDataUrl?: string;
  micrographPngDataUrl?: string;
}) {
  const { diagram, equilibrium, micro, diagramPngDataUrl, micrographPngDataUrl } = args;
  const now = new Date().toLocaleString();
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>MatEIS</Text>
            <Text style={styles.title}>Phase Diagram Report — {diagram.title}</Text>
          </View>
          <Text style={styles.meta}>{now}</Text>
        </View>

        <Text style={styles.p}>
          Alloy condition: {g(equilibrium.x, 4)} wt% {diagram.componentB} at {g(equilibrium.temperature, 4)} °C · Field: {equilibrium.region.name}
        </Text>

        {diagramPngDataUrl && <Image src={diagramPngDataUrl} style={styles.img} />}

        <Text style={styles.sectionTitle}>Phases present (Lever rule)</Text>
        <View style={styles.tableHeader}>
          <Text style={{ flex: 1.5 }}>Phase</Text>
          <Text style={{ flex: 1.2 }}>Composition (wt% {diagram.componentB})</Text>
          <Text style={{ flex: 1 }}>Amount (wt%)</Text>
        </View>
        {equilibrium.phases.map((p) => (
          <View style={styles.tableRow} key={p.phase}>
            <Text style={{ flex: 1.5 }}>{diagram.phaseLabel(p.phase)} ({p.phase})</Text>
            <Text style={{ flex: 1.2 }}>{g(p.composition, 4)}</Text>
            <Text style={{ flex: 1 }}>{(p.fraction * 100).toFixed(2)}%</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Calculations</Text>
        <View style={styles.formulaBox}>
          {equilibrium.formulas.map((f, i) => (
            <Text key={i} style={{ fontSize: 8.5, marginBottom: 2 }}>{f}</Text>
          ))}
        </View>

        {equilibrium.notes.map((n, i) => (
          <Text key={i} style={styles.p}>Note: {n}</Text>
        ))}
        <Footer />
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>MatEIS</Text>
            <Text style={styles.title}>Microstructure Analysis — {micro.classification}</Text>
          </View>
          <Text style={styles.meta}>{diagram.title}</Text>
        </View>

        {micrographPngDataUrl && <Image src={micrographPngDataUrl} style={styles.img} />}

        <Text style={styles.sectionTitle}>Microconstituents</Text>
        <View style={styles.tableHeader}>
          <Text style={{ flex: 2 }}>Constituent</Text>
          <Text style={{ flex: 1 }}>Mass fraction (wt%)</Text>
        </View>
        {micro.constituents.map((c) => (
          <View style={styles.tableRow} key={c.name}>
            <Text style={{ flex: 2 }}>{c.name}</Text>
            <Text style={{ flex: 1 }}>{(c.fraction * 100).toFixed(2)}%</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.p}>{micro.description}</Text>
        {micro.properties && (
          <>
            <Text style={styles.sectionTitle}>Typical behaviour</Text>
            <Text style={styles.p}>{micro.properties}</Text>
          </>
        )}
        {micro.formulas.length > 0 && (
          <View style={styles.formulaBox}>
            {micro.formulas.map((f, i) => (
              <Text key={i} style={{ fontSize: 8.5, marginBottom: 2 }}>{f}</Text>
            ))}
          </View>
        )}
        <Footer />
      </Page>
    </Document>
  );

  const blob = await pdf(doc).toBlob();
  downloadBlob(`mateis-phase-${diagram.key}-${equilibrium.x}-${equilibrium.temperature}.pdf`, blob);
}

export async function downloadSelectionPdf(args: {
  index: PerformanceIndex;
  constraintsSummary: string;
  ranked: RankedMaterial[];
}) {
  const { index, constraintsSummary, ranked } = args;
  const top = ranked.slice(0, 12);
  const now = new Date().toLocaleString();
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>MatEIS</Text>
            <Text style={styles.title}>Materials Selection Report — {index.label}</Text>
          </View>
          <Text style={styles.meta}>{now}</Text>
        </View>

        <Text style={styles.p}>Performance index: M = {formula(index)} ({index.useCase})</Text>
        <Text style={styles.p}>Active constraints: {constraintsSummary || "None"}</Text>
        <Text style={styles.p}>Qualifying candidates: {ranked.length}</Text>

        {top[0] && (
          <View style={styles.card}>
            <Text style={{ fontSize: 10, fontWeight: "bold", color: "#1f66d1" }}>
              Best material: {top[0].name} ({top[0].materialClass})
            </Text>
            <Text style={styles.p}>
              M = {g(top[0].indexValue, 4)} · ρ = {g(top[0].density, 3)} Mg/m³ · E = {g(top[0].modulus, 3)} GPa · σ = {g(top[0].strength, 3)} MPa ({top[0].strengthBasis}) · Cost = ${g(top[0].cost, 3)}/kg
            </Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Top {top.length} ranked materials</Text>
        <View style={styles.tableHeader}>
          <Text style={{ width: 26 }}>#</Text>
          <Text style={{ flex: 2.2 }}>Material</Text>
          <Text style={{ flex: 0.9 }}>Class</Text>
          <Text style={{ flex: 0.8 }}>ρ</Text>
          <Text style={{ flex: 0.8 }}>E</Text>
          <Text style={{ flex: 0.8 }}>σ</Text>
          <Text style={{ flex: 0.9 }}>Cost</Text>
          <Text style={{ flex: 0.9 }}>M</Text>
        </View>
        {top.map((r) => (
          <View style={styles.tableRow} key={r.name}>
            <Text style={{ width: 26 }}>{r.rank}</Text>
            <Text style={{ flex: 2.2 }}>{r.name}</Text>
            <Text style={{ flex: 0.9 }}>{r.materialClass}</Text>
            <Text style={{ flex: 0.8 }}>{g(r.density, 3)}</Text>
            <Text style={{ flex: 0.8 }}>{g(r.modulus, 3)}</Text>
            <Text style={{ flex: 0.8 }}>{g(r.strength, 3)}</Text>
            <Text style={{ flex: 0.9 }}>${g(r.cost, 3)}</Text>
            <Text style={{ flex: 0.9, fontWeight: "bold" }}>{g(r.indexValue, 4)}</Text>
          </View>
        ))}
        <Footer />
      </Page>
    </Document>
  );

  const blob = await pdf(doc).toBlob();
  downloadBlob(`mateis-selection-${index.key}.pdf`, blob);
}

export async function downloadCorrosionPdf(args: {
  materialName: string;
  environment: string;
  serviceLifeYears: number;
  rate: RateResult | null;
  tafel: TafelFit | null;
  galvanic: GalvanicAssessment | null;
  recommendations: Recommendation[];
  anodeDesign: AnodeDesign | null;
}) {
  const { materialName, environment, serviceLifeYears, rate, tafel, galvanic, recommendations, anodeDesign } = args;
  const now = new Date().toLocaleString();
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>MatEIS</Text>
            <Text style={styles.title}>Corrosion Assessment & Protection Report</Text>
          </View>
          <Text style={styles.meta}>{now}</Text>
        </View>

        <Text style={styles.p}>
          Material: {materialName} · Environment: {environment} · Design life: {serviceLifeYears} years
        </Text>

        {rate && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>1. Corrosion rate</Text>
            <Text style={styles.p}>
              {g(rate.mmPerYear, 4)} mm/y · {g(rate.mpy, 4)} mpy · {g(rate.umPerYear, 4)} µm/y — Rating: {rate.rating.name}
            </Text>
            <Text style={styles.p}>{rate.rating.text}</Text>
            {tafel && (
              <Text style={styles.p}>
                Tafel fit: i_corr = {g(tafel.iCorr * 1e6, 4)} µA/cm², βa = {g(tafel.betaA * 1000, 4)} mV/dec, βc = {g(tafel.betaC * 1000, 4)} mV/dec
              </Text>
            )}
          </View>
        )}

        {galvanic && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>2. Galvanic risk</Text>
            <Text style={styles.p}>
              Couple: {galvanic.anode.name} (anode) + {galvanic.cathode.name} (cathode) · ΔE = {g(galvanic.deltaE, 4)} V · Risk: {galvanic.level} (score {g(galvanic.score, 3)})
            </Text>
            {galvanic.explanation.map((line, i) => (
              <Text key={i} style={styles.p}>• {line}</Text>
            ))}
          </View>
        )}

        {recommendations.length > 0 && (
          <View style={{ marginTop: 6 }}>
            <Text style={styles.sectionTitle}>3. Protection plan</Text>
            {recommendations.map((rec, i) => (
              <View key={i} style={styles.card}>
                <Text style={{ fontSize: 9.5, fontWeight: "bold" }}>
                  [{rec.category}] {rec.title}
                </Text>
                <Text style={styles.p}>{rec.why}</Text>
                {rec.details.map((d, j) => (
                  <Text key={j} style={{ fontSize: 8.5, color: "#43536b" }}>• {d}</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {anodeDesign && (
          <View style={styles.formulaBox}>
            <Text style={{ fontSize: 9.5, fontWeight: "bold", marginBottom: 3 }}>
              Sacrificial anode sizing
            </Text>
            <Text style={{ fontSize: 8.5 }}>
              Required current: {g(anodeDesign.currentA, 4)} A · Charge: {Math.round(anodeDesign.chargeAh).toLocaleString()} A·h · Mass: {g(anodeDesign.massKg, 4)} kg
            </Text>
            <Text style={{ fontSize: 7.5, color: "#5d6e87", marginTop: 4 }}>{SITE_CONFIG.disclaimers.anode}</Text>
          </View>
        )}
        <Footer />
      </Page>
    </Document>
  );

  const blob = await pdf(doc).toBlob();
  downloadBlob(`mateis-corrosion-report.pdf`, blob);
}
