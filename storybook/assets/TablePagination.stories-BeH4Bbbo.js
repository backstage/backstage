import{T as f}from"./TablePagination-CZ07man9.js";import"./iframe-CRjrwID-.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DbrC0llN.js";import"./index-CX9abcNl.js";import"./Select-D5Q5g-LY.js";import"./BUIRoutingProvider-CJXv1IHT.js";import"./openLink-C3dJP0L_.js";import"./Button-BIMGAQtv.js";import"./utils-DmQ-QJ-d.js";import"./Label-B7Ys711R.js";import"./Hidden-6xcQ2Fas.js";import"./filterDOMProps-CN8wdF8k.js";import"./useLabel-Cilm6wZy.js";import"./useLabels-BTASKy6R.js";import"./number-avIWsyeU.js";import"./I18nProvider-BH6PJIns.js";import"./useButton-D3eYqcq2.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./getMetaValue-BxwAhwpS.js";import"./useFocusRing-NMPcwY3b.js";import"./useHover-CrD7AjFm.js";import"./FieldError-BJimYw_c.js";import"./Text-DIc11uZc.js";import"./Form-Bcddjqbw.js";import"./useFormValidation-DUNMjiiM.js";import"./ListBox-BvD9Zkh9.js";import"./useCollection-C5J4Lhza.js";import"./CollectionBuilder-B0lg1k_0.js";import"./keyboard-BpMEnyv5.js";import"./FocusScope-DtQJ-rfp.js";import"./useEvent-BnsCjMZX.js";import"./useControlledState-DYeQ9Pdm.js";import"./useLoadMoreSentinel-B_U3eWeu.js";import"./Autocomplete-DdtBy75r.js";import"./useLocalizedStringFormatter-CJokMB1j.js";import"./SelectionIndicator-Bcln_U8L.js";import"./Separator-DkNgLydm.js";import"./useListState-4BQHxnDr.js";import"./Dialog-CrfiLhDE.js";import"./Heading-CkCcsaGo.js";import"./useOverlayTriggerState-DAUsrPTD.js";import"./VisuallyHidden-CudZ6Z7h.js";import"./animation-DjhWjxb5.js";import"./useField-DX9HNayf.js";import"./useFormReset-D6XNO2yS.js";import"./Input-BqAcegma.js";import"./SearchField-BE_vlCkW.js";import"./useTextField-0fD1HYos.js";import"./useFilter-ApZIwVZ3.js";import"./useCollectionAdapter-fe30JKbN.js";import"./Avatar-DzgN6J7D.js";import"./Skeleton-8-VoOZWH.js";import"./FieldLabel-CgI-pemH.js";import"./FieldError-DbuhsoyR.js";import"./Popover-iw8VzcQQ.js";import"./Text-CDKpofP9.js";import"./ButtonIcon-DNv6Puo-.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
