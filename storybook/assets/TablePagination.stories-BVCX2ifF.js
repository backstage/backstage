import{T as f}from"./TablePagination-BITHUY_f.js";import"./iframe-DFggDLQ0.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-LOFLeKVf.js";import"./index-B0fvM41_.js";import"./Select-CGR8HKZn.js";import"./BUIRoutingProvider-DjwGEfxK.js";import"./openLink-Du8f0m7Z.js";import"./Button-BXPiNuur.js";import"./utils-BDeqIYzX.js";import"./Label-D885-jyb.js";import"./Hidden-DUewrXHX.js";import"./filterDOMProps-DsciZ2qO.js";import"./useLabel-d-scpnUk.js";import"./useLabels-C6mJ--EZ.js";import"./number-BV21aUUQ.js";import"./I18nProvider-By0Dn4kf.js";import"./useButton-g4upYRTc.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./getMetaValue-Bp1S9QOC.js";import"./useFocusRing-BC2_2NH6.js";import"./useHover-7tp7dFT9.js";import"./FieldError-D63-lqga.js";import"./Text-BlMVpQ4S.js";import"./Form-CU6SZMDp.js";import"./useFormValidation-CmttTq9L.js";import"./ListBox-s_F2R570.js";import"./useCollection-C3J15MtS.js";import"./CollectionBuilder-DPlFf1zz.js";import"./keyboard-Xk34DOS4.js";import"./FocusScope-CvemnyOo.js";import"./useEvent-CkI3C8TI.js";import"./useControlledState-MG1RLIL1.js";import"./useLoadMoreSentinel-C7EFBHEm.js";import"./Autocomplete-D3AVBBZj.js";import"./useLocalizedStringFormatter-T1mfzzll.js";import"./SelectionIndicator-CDs0lR-2.js";import"./Separator-DP5cIbnJ.js";import"./useListState-Bfjd4C-w.js";import"./Dialog-BT9l32yQ.js";import"./Heading-D698aCto.js";import"./useOverlayTriggerState-Bb-uIT7W.js";import"./VisuallyHidden-Btewrnfn.js";import"./animation-C6nsvywv.js";import"./useField-CjLtPWWt.js";import"./useFormReset-DdZ9-sEt.js";import"./Input-C7SURyV7.js";import"./SearchField-BkubHmLb.js";import"./useTextField-DjysM43F.js";import"./useFilter-DwHMWpEo.js";import"./useCollectionAdapter-C5dGgAtB.js";import"./Avatar-BUaMLgDE.js";import"./Skeleton-Bmrrek_5.js";import"./FieldLabel-CV5TtcjF.js";import"./FieldError-GTnu8o0K.js";import"./Popover-TcAZoCmA.js";import"./Text-CoaU_vYc.js";import"./ButtonIcon-u1_Kt-B9.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
