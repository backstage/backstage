import{T as f}from"./TablePagination-Cr_zwlME.js";import"./iframe-qNBXTBGT.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BNmeZnT9.js";import"./index-DE4PBhqx.js";import"./Select-Wvaw-BoN.js";import"./BUIRoutingProvider-tjHFZhsL.js";import"./openLink-BtHwOCBM.js";import"./Button-Dn-W9036.js";import"./utils-AVybiMw9.js";import"./Label-hx9_i2tY.js";import"./Hidden-BKAu-Ii0.js";import"./filterDOMProps-BShFhimH.js";import"./useLabel-DOqNDUlS.js";import"./useLabels-BcSFV1vO.js";import"./number-BFMhNfIB.js";import"./I18nProvider-dL-lQI6s.js";import"./useButton-CErPt5ME.js";import"./usePress-CyxBreKO.js";import"./textSelection-B_K-A-YS.js";import"./getMetaValue-B-KgIa3m.js";import"./useFocusRing-ltuK6PlH.js";import"./useHover-BBsnYm7C.js";import"./FieldError-BdhJ7-Iz.js";import"./Text-BFfpmGLN.js";import"./Form-hlfeQKe8.js";import"./useFormValidation-DNu7DYar.js";import"./ListBox-D89oBAAP.js";import"./useCollection-oDhTKMDw.js";import"./CollectionBuilder-DwH_6c5m.js";import"./keyboard-CqglXOwO.js";import"./FocusScope-CMGxxgPy.js";import"./useEvent-DzIqikJR.js";import"./useControlledState-BQBnTp-X.js";import"./useLoadMoreSentinel-D40D56O0.js";import"./Autocomplete-BGv4kW_O.js";import"./useLocalizedStringFormatter-tQEn5Wpb.js";import"./SelectionIndicator-DeQiTIth.js";import"./Separator-D7KW9mci.js";import"./useListState-Bc-NuH2I.js";import"./Dialog-CckvMokq.js";import"./Heading-BCxvr955.js";import"./useOverlayTriggerState-DqmLOslw.js";import"./VisuallyHidden-ClseF82S.js";import"./animation-CJRsKKl0.js";import"./useField-CU9kimLy.js";import"./useFormReset-DioD36uQ.js";import"./Input-C9o6muHS.js";import"./SearchField-CiCE6sRj.js";import"./useTextField-Dn18VGu6.js";import"./useFilter-XY_OZQV3.js";import"./useCollectionAdapter-DOyLvqDJ.js";import"./Avatar-DyCbNYwp.js";import"./Skeleton-2aIGyA5L.js";import"./FieldLabel-7QBu4Rte.js";import"./FieldError-Y09aQm52.js";import"./Popover-3QAWdFBA.js";import"./Text-Br_YS_cw.js";import"./ButtonIcon-Bq3TnGYI.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
