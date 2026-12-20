import{T as f}from"./TablePagination-CbLhMi6c.js";import"./iframe-DXvAtda5.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-wHoPpimG.js";import"./index-fjc1K7Qq.js";import"./Select-DO9EIQm9.js";import"./BUIRoutingProvider-Ca6igbVJ.js";import"./openLink-Da7g8WYq.js";import"./Button-X6elNmXA.js";import"./utils-Bga1-uOR.js";import"./Label-BSRKOKld.js";import"./Hidden-DhrdMs0X.js";import"./filterDOMProps-DzeXo6cy.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./number-DcfOZPCE.js";import"./I18nProvider-B8bvFX8m.js";import"./useButton-DseO0ZLt.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./getMetaValue-D1gcLit6.js";import"./useFocusRing-BGrHBbr3.js";import"./useHover-qlqx_1DC.js";import"./FieldError-BqqD7s_Z.js";import"./Text-BPaQgQCS.js";import"./Form-CyPvIBBf.js";import"./useFormValidation-B1Fbz3di.js";import"./ListBox-CkRf-gJO.js";import"./useCollection-Dm2LsGlS.js";import"./CollectionBuilder-D_YEq4sd.js";import"./keyboard-Bciw5Obx.js";import"./FocusScope-BhtGwrkl.js";import"./useEvent--w7VAUJn.js";import"./useControlledState-CIId-_T-.js";import"./useLoadMoreSentinel-CoISrrwj.js";import"./Autocomplete-DXSYmv0j.js";import"./useLocalizedStringFormatter-BTHANRRJ.js";import"./SelectionIndicator-ONB2NM7l.js";import"./Separator-D1TuKt7w.js";import"./useListState-CiutZTKE.js";import"./Dialog-BDpfIjhz.js";import"./Heading-CniDFIIu.js";import"./useOverlayTriggerState-C5fuY462.js";import"./VisuallyHidden-BbC9Rn0j.js";import"./animation-sOgxvxwc.js";import"./useField-DDtHILsm.js";import"./useFormReset-TQqHPl02.js";import"./Input-DG86w_fx.js";import"./SearchField-BMNsuH7i.js";import"./useTextField-CTjoA4h6.js";import"./useFilter-r3a5ybje.js";import"./useCollectionAdapter-DPHOC--v.js";import"./Avatar-DzZHlNXh.js";import"./Skeleton-BGPkveEP.js";import"./FieldLabel-BGNAJVSw.js";import"./FieldError-CavOPDZ0.js";import"./Popover-C-3CbPj3.js";import"./Text-BSeK4OZF.js";import"./ButtonIcon-DwwYI9Zc.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
