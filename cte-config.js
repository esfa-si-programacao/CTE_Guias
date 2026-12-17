/**
 * Configuração central do Portal de Ajuda CTE Informático (Escolas de Mangualde).
 *
 * Edite APENAS este ficheiro para atualizar contactos, formulários de requisição/devolução
 * e ligações NotebookLM em todo o portal (página inicial, Ajuda IA e páginas dos equipamentos).
 */
window.CTE_CONFIG = {
  // 1. Contacto global do CTE (exibido no rodapé e no diagnóstico quando preenchido)
  contactoCTE: {
    nome: "",     // ex.: "Equipa CTE Informático"
    email: "",    // ex.: "cte@escolasdemangualde.pt"
    sala: "",     // ex.: "Estúdio 4C / Oficinas CTE"
    horario: ""   // ex.: "2.ª a 6.ª, 09:00–17:00"
  },

  // 2. Formulários globais (usados por omissão em todos os equipamentos)
  urlRequisicao: "",        // URL do formulário de requisição de equipamento
  urlRegistoDevolucao: "",  // URL do formulário de registo de devolução (pode ser o mesmo)

  // 3. Validade da checklist de devolução no navegador (em horas)
  checklistValidadeHoras: 4,

  // 4. Ligações NotebookLM (Ajuda IA) por equipamento
  notebooks: {
    nao: "https://notebook.google.com/notebook/452e2b41-31ec-4870-af6f-6f955c408fa5/preview",
    avata2: "https://notebook.google.com/notebook/7e02c760-40c7-4cf1-a673-5e48e83a7505/preview",
    quest3: "https://notebook.google.com/notebook/33afbc15-9471-4332-996d-c35ea62004d6/preview",
    robomaster: "https://notebook.google.com/notebook/e3067140-32a5-4401-bc80-1ca6734cd525/preview",
    pocket2: "https://notebook.google.com/notebook/f520d382-dd9d-4cdb-a1f6-e05ca99b6f42/preview",
    einstar: "https://notebook.google.com/notebook/49740658-0059-406a-8b2f-f6f42fc00f2c/preview",
    tuxedo: "https://notebook.google.com/notebook/4211c353-3f15-477e-b494-b00731fc21d9/preview",
    cricut: "https://notebook.google.com/notebook/098c5265-3c2e-42fe-9985-d22052403f5e/preview",
    activpanel: "https://notebook.google.com/notebook/58586214-92df-4d9f-b908-c215ea7e46dd/preview",
    optika: "https://notebook.google.com/notebook/c20c4b03-06e7-439c-9a1d-b6b20d47f1a5/preview",
    wacom: "https://notebook.google.com/notebook/9edbf792-825e-4a1e-9ec3-fda05c417731/preview",
    canon6d: "https://notebook.google.com/notebook/5f14b3f5-9f6c-4e2c-8b3f-1b033faa106b/preview",
    g7x3: "https://notebook.google.com/notebook/c20790bf-caea-446f-8ed7-43ed1f221031/preview",
    ax43a: "https://notebook.google.com/notebook/53f99127-ebc2-447a-a2ad-db246590049f/preview",
    mc2500: "https://notebook.google.com/notebook/180103e0-f8c9-4756-83c4-aae68ea3b4fd/preview",
    ugvbeast: "https://notebook.google.com/notebook/e31293fb-fdb3-4e22-aee6-4ed837f0178d/preview",
    snapmaker: "https://notebook.google.com/notebook/de629e5f-f864-44e8-b96b-0a66a2da1588/preview",
    redes: "https://notebook.google.com/notebook/6acc8d49-f8cb-4748-a175-401d68c5c360/preview"
  },

  // 5. (Opcional) Substituições específicas por equipamento.
  // Deixe vazio ("") para herdar automaticamente os URLs globais definidos acima.
  equipamentos: {
    nao:        { urlRequisicao: "", urlRegistoDevolucao: "" },
    avata2:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    quest3:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    robomaster: { urlRequisicao: "", urlRegistoDevolucao: "" },
    pocket2:    { urlRequisicao: "", urlRegistoDevolucao: "" },
    einstar:    { urlRequisicao: "", urlRegistoDevolucao: "" },
    tuxedo:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    cricut:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    activpanel: { urlRequisicao: "", urlRegistoDevolucao: "" },
    optika:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    wacom:      { urlRequisicao: "", urlRegistoDevolucao: "" },
    canon6d:    { urlRequisicao: "", urlRegistoDevolucao: "" },
    g7x3:       { urlRequisicao: "", urlRegistoDevolucao: "" },
    ax43a:      { urlRequisicao: "", urlRegistoDevolucao: "" },
    mc2500:     { urlRequisicao: "", urlRegistoDevolucao: "" },
    ugvbeast:   { urlRequisicao: "", urlRegistoDevolucao: "" },
    snapmaker:  { urlRequisicao: "", urlRegistoDevolucao: "" },
    redes:      { urlRequisicao: "", urlRegistoDevolucao: "" }
  },

  /**
   * Devolve a configuração efetiva para a página de um equipamento.
   * @param {string} key - Chave do equipamento (nao, avata2, quest3, robomaster, pocket2, einstar, tuxedo, cricut, activpanel, optika, wacom, canon6d, g7x3, ax43a, mc2500, ugvbeast, snapmaker, redes)
   * @param {object} [fallback] - Valores de salvaguarda caso algum campo não exista
   */
  getEquipConfig: function(key, fallback) {
    var base = fallback || {};
    var eq = (this.equipamentos && this.equipamentos[key]) || {};
    var hasNb = !!(this.notebooks && Object.prototype.hasOwnProperty.call(this.notebooks, key));
    var c = this.contactoCTE || base.contactoCTE || {};
    return {
      contactoCTE: {
        nome: c.nome || "",
        email: c.email || "",
        sala: c.sala || "",
        horario: c.horario || ""
      },
      urlRequisicao: eq.urlRequisicao || this.urlRequisicao || base.urlRequisicao || "",
      urlRegistoDevolucao: eq.urlRegistoDevolucao || this.urlRegistoDevolucao || base.urlRegistoDevolucao || "",
      urlNotebookLM: hasNb ? (this.notebooks[key] || "") : (base.urlNotebookLM || ""),
      checklistValidadeHoras: this.checklistValidadeHoras || base.checklistValidadeHoras || 4
    };
  }
};
