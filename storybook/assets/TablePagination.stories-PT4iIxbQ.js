import{T as f}from"./TablePagination-kadZQ5vJ.js";import"./iframe-BNlXRYEK.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DbuQ1aef.js";import"./index-CTeXAkpX.js";import"./Select-BREn59XJ.js";import"./BUIRoutingProvider-5mQ04luK.js";import"./openLink-AYZy-tfI.js";import"./Button-DL57RqGj.js";import"./utils-BOTVp6ol.js";import"./Label-BNXZUxdo.js";import"./Hidden-35ClmOsw.js";import"./filterDOMProps-B5pX-HQm.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./number-CsVmoC8s.js";import"./I18nProvider-LLVvPA--.js";import"./useButton-BKYZAGsZ.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./getMetaValue-gTVstFQa.js";import"./useFocusRing-B4X02W1m.js";import"./useHover-BSW-c3fk.js";import"./FieldError-CCuDrX4O.js";import"./Text-Dy6h6amc.js";import"./Form-Bm-satSB.js";import"./useFormValidation-BrMqOWF3.js";import"./ListBox-BjEvi94B.js";import"./useCollection-Bp6H06--.js";import"./CollectionBuilder-Cjsx7lmm.js";import"./keyboard-oAumqpxk.js";import"./FocusScope-DUmwj-N2.js";import"./useEvent-2-avWBCx.js";import"./useControlledState-J0ffX50J.js";import"./useLoadMoreSentinel-B2FY_g8D.js";import"./Autocomplete-D8VMgQFV.js";import"./useLocalizedStringFormatter-DwZD-6hy.js";import"./SelectionIndicator-DJjJMVAL.js";import"./Separator-B6iGstzo.js";import"./useListState-Dwnzm0rQ.js";import"./Dialog-C4cTZC1T.js";import"./Heading-BI-Ve7aW.js";import"./useOverlayTriggerState-Bx72qMav.js";import"./VisuallyHidden-BJH1ukzI.js";import"./animation-DJ-BFd_W.js";import"./useField-Cxc0kSbm.js";import"./useFormReset-Bo6PL0u5.js";import"./Input-C-FT9x8q.js";import"./SearchField-XGsMX3au.js";import"./useTextField-DOrpxycl.js";import"./useFilter-bcJs708V.js";import"./useCollectionAdapter-CsaHPI0P.js";import"./Avatar-DjPEr5s2.js";import"./Skeleton-CMS2ccUw.js";import"./FieldLabel-CJUY64hn.js";import"./FieldError-Dd8XP4oh.js";import"./Popover-D3V1rxLf.js";import"./Text-BN6xgv4k.js";import"./ButtonIcon-LGuLqQ64.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
