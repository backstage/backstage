import{T as f}from"./TablePagination-D_X1FWKx.js";import"./iframe-Cwfxd84X.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-wLxJ2QXz.js";import"./index-BKyn4E7X.js";import"./Select-xV5nle8A.js";import"./BUIRoutingProvider-CzWQr7Oa.js";import"./openLink-obHgafK9.js";import"./Button-BJbeLPXM.js";import"./utils--IbwqUh5.js";import"./Label-D9bWv_1J.js";import"./Hidden-iRYWaPAD.js";import"./filterDOMProps-SqVBlljH.js";import"./useLabel-CJ4begaz.js";import"./useLabels-BLdhqOvE.js";import"./number-Tu81gHvr.js";import"./I18nProvider-Cduov8vt.js";import"./useButton-BUyGh08D.js";import"./usePress-DZmoTjM5.js";import"./textSelection-BOr35R6k.js";import"./getMetaValue-Ct4QwshI.js";import"./useFocusRing-ct1I2PsY.js";import"./useHover-F-Zqyvov.js";import"./FieldError-om5yaKmb.js";import"./Text-BGYnJflu.js";import"./Form-C0SSutFR.js";import"./useFormValidation-BF_FL5kL.js";import"./ListBox-BeLJnDbU.js";import"./useCollection-BrsR4qJU.js";import"./CollectionBuilder-FQYItfpx.js";import"./keyboard-BwU5vcMZ.js";import"./FocusScope-CNmxVoRm.js";import"./useEvent-BlEDANHD.js";import"./useControlledState-RoRNj7bX.js";import"./useLoadMoreSentinel-Dltu6BCV.js";import"./Autocomplete-DqO2nQ0O.js";import"./useLocalizedStringFormatter-C1CL9Wk2.js";import"./SelectionIndicator-BLCyu_Eu.js";import"./Separator-Bwr_A25U.js";import"./useListState-Cp2_xkmc.js";import"./Dialog-CxyZgGQ2.js";import"./Heading-DrIueYbj.js";import"./useOverlayTriggerState-CXPfc1r7.js";import"./VisuallyHidden-CxPx5nvn.js";import"./animation-Cdt7aqR1.js";import"./useField-CMrRMUKV.js";import"./useFormReset-DTe8unGZ.js";import"./Input-LVIIdFq5.js";import"./SearchField-CIqrAR12.js";import"./useTextField-K72aLM5z.js";import"./useFilter-CYgVICQH.js";import"./useCollectionAdapter-xwNKUje1.js";import"./Avatar-BE5pXcXW.js";import"./Skeleton-B1tHW1CY.js";import"./FieldLabel-CF5mPg0R.js";import"./FieldError-DNIWAVqA.js";import"./Popover-Dir42JA9.js";import"./Text-DEKFOm4c.js";import"./ButtonIcon-GGvE72QW.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
