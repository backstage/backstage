import{T as f}from"./TablePagination-RX3rBHXU.js";import"./iframe-C4wVI7WI.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-uwqfHyYc.js";import"./index-DNYkB6fS.js";import"./Select-Cj9VXdnG.js";import"./BUIRoutingProvider-3MXSP5uP.js";import"./openLink-DZkKvTMJ.js";import"./Button-TT-I6jga.js";import"./utils-ewblzD25.js";import"./Label-o5WVDWpp.js";import"./Hidden-bWly5PMe.js";import"./filterDOMProps-QGhhLGBE.js";import"./useLabel-DmJkFqqm.js";import"./useLabels-CwIOiY75.js";import"./number-CgCjwInV.js";import"./I18nProvider-CFzOFQI9.js";import"./useButton-BjcXbmug.js";import"./usePress-DMTKYoWY.js";import"./textSelection-pahAuIJv.js";import"./getMetaValue-kpcALUvU.js";import"./useFocusRing-DMYPntq8.js";import"./useHover-o6TVWPXr.js";import"./FieldError-CuEW9hCP.js";import"./Text-D3_y0yIJ.js";import"./Form-C_HC_1TY.js";import"./useFormValidation-BFmE7M-X.js";import"./ListBox-CstbtlCX.js";import"./useCollection-DAncSPmk.js";import"./CollectionBuilder-WGPjDjFN.js";import"./keyboard-BSbkXNQv.js";import"./FocusScope-CSR07rsd.js";import"./useEvent-yhy09s3Z.js";import"./useControlledState-CYDoXxhW.js";import"./useLoadMoreSentinel-DfjHkoOW.js";import"./Autocomplete-CY4Cay2a.js";import"./useLocalizedStringFormatter-B-k9SysJ.js";import"./SelectionIndicator-BJLjwq9X.js";import"./Separator-IroVc6Qf.js";import"./useListState-Bntt1sWK.js";import"./Dialog-BnICHrVS.js";import"./Heading-BxAMMPOB.js";import"./useOverlayTriggerState-5-7jNnAA.js";import"./VisuallyHidden-CeQs1b_q.js";import"./animation-Dh_QJ25h.js";import"./useField-4Xh7EN7I.js";import"./useFormReset-Cap0wDmy.js";import"./Input-CLFXNd4k.js";import"./SearchField-Dd2_v508.js";import"./useTextField-DanoWX2f.js";import"./useFilter-BlK6XxJq.js";import"./useCollectionAdapter-CvIN5Fur.js";import"./Avatar-DKMndZsv.js";import"./Skeleton-D5mfBeo_.js";import"./FieldLabel-eQZn7Jh1.js";import"./FieldError-CYHQZgOK.js";import"./Popover-DwaJOBax.js";import"./Text-Bx7ds1xp.js";import"./ButtonIcon-D89gsOXv.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
