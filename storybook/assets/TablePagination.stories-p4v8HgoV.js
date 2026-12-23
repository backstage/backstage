import{T as f}from"./TablePagination-DaihwY6C.js";import"./iframe-DkKyqtnf.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-D8wa8JNz.js";import"./index-cilE16dX.js";import"./Select-QP6vpjM7.js";import"./BUIRoutingProvider-C9bK8_sR.js";import"./openLink-DpG4Olxn.js";import"./Button-Dpk0USjr.js";import"./utils-DAGpLBEk.js";import"./Label-CrQC5z4q.js";import"./Hidden-DqQ5SiCo.js";import"./filterDOMProps-DcWVPh56.js";import"./useLabel-DzPhVi9R.js";import"./useLabels-C8sp1NFZ.js";import"./number-CdWKSGu_.js";import"./I18nProvider-DLmjN-vw.js";import"./useButton-D7J8RYWt.js";import"./usePress-8ZS98_rM.js";import"./textSelection-DTeEebRz.js";import"./getMetaValue-BR4Hvyy1.js";import"./useFocusRing-vAAO4-NG.js";import"./useHover-D7f4NjlW.js";import"./FieldError-DoGHD4hW.js";import"./Text-BRu7yDr7.js";import"./Form-ClJG4eHa.js";import"./useFormValidation-BdSyZ4Ng.js";import"./ListBox-CU_BihwO.js";import"./useCollection-D36zFxNJ.js";import"./CollectionBuilder-95Frlkyq.js";import"./keyboard-zrZI_m1Z.js";import"./FocusScope-CKf9PCm-.js";import"./useEvent-tXgZS-rl.js";import"./useControlledState-D6vuqDcP.js";import"./useLoadMoreSentinel-DWtJAz30.js";import"./Autocomplete-EYIpyDFO.js";import"./useLocalizedStringFormatter-lKZK9_-n.js";import"./SelectionIndicator-BONoDq_6.js";import"./Separator-LhXD5hR-.js";import"./useListState-CihPk_OL.js";import"./Dialog-C8R_5ZX3.js";import"./Heading-Bkpr5BXi.js";import"./useOverlayTriggerState-BDe9D59u.js";import"./VisuallyHidden-Bema0iRi.js";import"./animation-DT6XK8T4.js";import"./useField-aeYUTy41.js";import"./useFormReset-DIyIuVsk.js";import"./Input-Mk-AoW35.js";import"./SearchField-Bpc0XO23.js";import"./useTextField-BkB3EpSa.js";import"./useFilter-BhOg-Dpg.js";import"./useCollectionAdapter-C-zoCJWR.js";import"./Avatar-CurtGRWc.js";import"./Skeleton-DoJ3e1Ez.js";import"./FieldLabel-olqqb7lV.js";import"./FieldError-B0k2KnUW.js";import"./Popover-Bk0ktahP.js";import"./Text-DDAP62WX.js";import"./ButtonIcon-D1bsksSk.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
