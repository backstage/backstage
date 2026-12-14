import{T as P}from"./TablePagination-CVcICfrk.js";import"./iframe-C4SoTSOG.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-B_ABXSrM.js";import"./index-CSJ6xwMw.js";import"./Select-CAEwHayO.js";import"./BUIRoutingProvider-Du0r29RU.js";import"./useFocusRing-DAI3fRj5.js";import"./Button-C-Zv0qKj.js";import"./utils-BlJL7LJd.js";import"./Label-CE8CXatf.js";import"./Hidden-CHpNLTyZ.js";import"./useLabel-_Hyy4RBr.js";import"./useLabels-Dfa6q-dz.js";import"./number-CAbQVXR7.js";import"./I18nProvider-n1GlmX1O.js";import"./useButton-BH0m6SP3.js";import"./usePress-Bdnoh6bu.js";import"./textSelection-ClO6EZbP.js";import"./getMetaValue-DCF01JJa.js";import"./useHover-CrFJdZUW.js";import"./FieldError-CAExgeM9.js";import"./Text-BsLTH3KJ.js";import"./Form-DHQ3qoMY.js";import"./useFormValidation-CSLNbQk-.js";import"./ListBox-CMTeXQFh.js";import"./useCollection-D3faT-kC.js";import"./keyboard-BlEIJAE3.js";import"./FocusScope-B_WVdHoG.js";import"./useEvent-Bm2m3dxC.js";import"./useControlledState-oGOLnJed.js";import"./useLoadMoreSentinel-DC3r14a5.js";import"./Autocomplete-BO6NwEBG.js";import"./useLocalizedStringFormatter-Ba1AUux0.js";import"./SelectionIndicator-D7thBYXi.js";import"./useListState-CWHQC72u.js";import"./Dialog-CqCwn8Hi.js";import"./Heading-D983Piim.js";import"./useOverlayTriggerState-COu4nGz_.js";import"./VisuallyHidden-BWyOtuaU.js";import"./animation-B753j-Er.js";import"./useField-BG6RfOy9.js";import"./useFormReset-Cb2GwmrN.js";import"./Input-DGyKJwRl.js";import"./SearchField-BWNTBUbB.js";import"./useTextField-BSseQUHL.js";import"./useFilter-CsUABF2T.js";import"./useCollectionAdapter-BqVhpe4G.js";import"./Avatar-Dmq9iWdj.js";import"./Skeleton-CrQTSKnF.js";import"./FieldLabel-BbAzrxjr.js";import"./FieldError-B3ciMoXa.js";import"./Popover-BKnsocMQ.js";import"./Text-GyF1sigf.js";import"./ButtonIcon-D_WP0432.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
