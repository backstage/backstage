import{T as f}from"./TablePagination-BXJHhpbO.js";import"./iframe-b-099oUY.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-_cdZxeHN.js";import"./index-DCxf5UiJ.js";import"./Select-DRGmnfDy.js";import"./BUIRoutingProvider-6F-VsHTe.js";import"./openLink-CkS9OkJI.js";import"./Button-Bv1Wc5wI.js";import"./utils-BcZOjE46.js";import"./Label-BpceP1C4.js";import"./Hidden-MtBgmG93.js";import"./filterDOMProps-BvJXCKk3.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./number-D6TiGdqC.js";import"./I18nProvider-WUSs6ely.js";import"./useButton-DCNMhMhO.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./getMetaValue-5TgIQIFF.js";import"./useFocusRing-DbrzlkJ5.js";import"./useHover-BrchwSoU.js";import"./FieldError-DVNJipvU.js";import"./Text-QDC9sxQ6.js";import"./Form-CzYXbleE.js";import"./useFormValidation--mOXP5q2.js";import"./ListBox-BHVKtUFG.js";import"./useCollection-Cm4REWEO.js";import"./CollectionBuilder-CZJJtjVk.js";import"./keyboard-BL1sCqHe.js";import"./FocusScope-CIDgMK7t.js";import"./useEvent-TAPLmRPe.js";import"./useControlledState-DvSs12Vx.js";import"./useLoadMoreSentinel-CgfZqeRh.js";import"./Autocomplete-DOLrtMhi.js";import"./useLocalizedStringFormatter-DoyLLNX9.js";import"./SelectionIndicator-CxFltHeV.js";import"./Separator-B1TOG1Ro.js";import"./useListState-CVIrZUFx.js";import"./Dialog-DMuJedlB.js";import"./Heading-DTgrn3rm.js";import"./useOverlayTriggerState-Xy90ppLo.js";import"./VisuallyHidden-B9M4FVL-.js";import"./animation-CUwLXcdR.js";import"./useField-2f06Xi0H.js";import"./useFormReset-B2Q247AH.js";import"./Input-BsHXdWp1.js";import"./SearchField-BLssJQIg.js";import"./useTextField-CzfEc_JX.js";import"./useFilter-CfAeeWgJ.js";import"./useCollectionAdapter-BzBDOlKZ.js";import"./Avatar-tAA_fysM.js";import"./Skeleton-xmJOWV93.js";import"./FieldLabel-BqvVTt9F.js";import"./FieldError-DQuPpBeL.js";import"./Popover-CeXHoMcy.js";import"./Text--7o_2VHz.js";import"./ButtonIcon-CM-TJ3fY.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
