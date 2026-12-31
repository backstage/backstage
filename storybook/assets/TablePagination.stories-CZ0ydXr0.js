import{T as f}from"./TablePagination-C_u2TesF.js";import"./iframe-szdneZM6.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DE3N0whz.js";import"./index-DJ_Gw8a6.js";import"./Select-GUs9f9JO.js";import"./BUIRoutingProvider-7nLmXsd8.js";import"./openLink-B_YCBKfk.js";import"./Button-ClirfJh4.js";import"./utils-C4RF0IDF.js";import"./Label-CndCL8qM.js";import"./Hidden-DFwQ9UX0.js";import"./filterDOMProps-BJlnOkd3.js";import"./useLabel-B6TXdGMb.js";import"./useLabels-x64S6SgS.js";import"./number-WZ2Tg-VC.js";import"./I18nProvider-CtnnjpJf.js";import"./useButton-9_iyBvKn.js";import"./usePress-B_KGYK52.js";import"./textSelection-D9cJ3HeU.js";import"./getMetaValue-D7IbL65h.js";import"./useFocusRing-BHhgOeCh.js";import"./useHover-DIAovsWe.js";import"./FieldError-BJwQujeb.js";import"./Text-CvBc0KHR.js";import"./Form-DnqVCRvH.js";import"./useFormValidation-DWs_1SHI.js";import"./ListBox-BzivzyoZ.js";import"./useCollection-1PiecNDL.js";import"./CollectionBuilder-Cy6sP_kw.js";import"./keyboard-kZmoO_aD.js";import"./FocusScope-BgUpHfkk.js";import"./useEvent-CgqPwiY2.js";import"./useControlledState-D3yyAaAc.js";import"./useLoadMoreSentinel-DqvzX3PF.js";import"./Autocomplete-BasfD70z.js";import"./useLocalizedStringFormatter-BGf6GPwz.js";import"./SelectionIndicator-Dz8PLQmD.js";import"./Separator-BfLeDXV1.js";import"./useListState-Cim3rA1C.js";import"./Dialog--qIn5prd.js";import"./Heading-R0tEqU7i.js";import"./useOverlayTriggerState-BwkOyL1n.js";import"./VisuallyHidden-DuqfCDvr.js";import"./animation-VcfWqhW7.js";import"./useField-S3pBwUXN.js";import"./useFormReset-BKzhaGy-.js";import"./Input-C9RyuZJQ.js";import"./SearchField-DaYDIx-_.js";import"./useTextField-DvffCEau.js";import"./useFilter-CLq-s5xg.js";import"./useCollectionAdapter-DMjROBfe.js";import"./Avatar-CvDPvbiC.js";import"./Skeleton-nGU9zcAk.js";import"./FieldLabel-2jUrf1r9.js";import"./FieldError-CSKyP-uV.js";import"./Popover-D-3E-Naq.js";import"./Text-WQ4ZWUaB.js";import"./ButtonIcon-CJUI9UDf.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onFirstPage: noop,
    onNextPage: noop,
    onPreviousPage: noop,
    onLastPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showFirstLastButtons: true
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined,
    onFirstPage: undefined,
    onLastPage: undefined
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...g.parameters?.docs?.source}}};const Co=["Default","WithFirstLastButtons","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{i as CursorPagination,p as CustomLabel,o as Default,g as EmptyState,r as FirstPage,a as LastPage,s as MiddlePage,t as WithFirstLastButtons,n as WithoutPageSizeOptions,Co as __namedExportsOrder,Fo as default};
