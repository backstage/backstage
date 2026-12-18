import{T as f}from"./TablePagination-D0c_gOxH.js";import"./iframe-CpWFrTv6.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-Dh2gEfa6.js";import"./index-DFeG4DRW.js";import"./Select-CzfgYLRy.js";import"./BUIRoutingProvider-BWpLWq41.js";import"./openLink-CRSUmF9H.js";import"./Button-DlvouDm0.js";import"./utils-CDT9tY2S.js";import"./Label-Bvv7VhQS.js";import"./Hidden-Dcs5W3HO.js";import"./filterDOMProps-B_LRQ0gi.js";import"./useLabel-D_sXTCHO.js";import"./useLabels-B3ziwJR7.js";import"./number-BCCt_cUM.js";import"./I18nProvider-CRirKOMA.js";import"./useButton-DcEy7E7O.js";import"./usePress-CWnBa2pr.js";import"./textSelection-DvdllXPZ.js";import"./getMetaValue-B5v1OLn3.js";import"./useFocusRing-pSbT8Kry.js";import"./useHover-7UHS_zKF.js";import"./FieldError-B-jWK6Sw.js";import"./Text-DQ6obkK9.js";import"./Form-CuQGOrPT.js";import"./useFormValidation-Cur0ZOXd.js";import"./ListBox-cZithZqf.js";import"./useCollection-CUfPLg1u.js";import"./CollectionBuilder-Cb0-NFfG.js";import"./keyboard-CtHdo0qK.js";import"./FocusScope-CLc7t2hw.js";import"./useEvent-DA1vBrh4.js";import"./useControlledState-CaNP8dJw.js";import"./useLoadMoreSentinel-BRlFE070.js";import"./Autocomplete-DZ0WCin3.js";import"./useLocalizedStringFormatter-jc5sF4Zn.js";import"./SelectionIndicator-Cij4pEZw.js";import"./Separator-CUJZv3av.js";import"./useListState-BWIqSTdE.js";import"./Dialog-BoemKr4d.js";import"./Heading-Ce38451O.js";import"./useOverlayTriggerState-BO3IAucX.js";import"./VisuallyHidden-tJGXQgpo.js";import"./animation-Bv-wAIBN.js";import"./useField-C9OU5ioH.js";import"./useFormReset-kVeTx1gV.js";import"./Input-96XzWB02.js";import"./SearchField-Dz6ovTrw.js";import"./useTextField-h0Ke41sc.js";import"./useFilter-BoLDotRT.js";import"./useCollectionAdapter-CW6f0Fwb.js";import"./Avatar-uph0zGez.js";import"./Skeleton-DkuNjM1Q.js";import"./FieldLabel-YqGCOBmv.js";import"./FieldError-64ZaBlh7.js";import"./Popover-BY-nDCWg.js";import"./Text-DUfmcpTJ.js";import"./ButtonIcon-CQHl6QCn.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
