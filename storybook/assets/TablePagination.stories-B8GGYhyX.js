import{T as P}from"./TablePagination-DqCQTTFQ.js";import"./iframe-DxMl12f0.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DkL9ubw7.js";import"./index-B_F3XhPU.js";import"./Select-Dle1J94I.js";import"./BUIRoutingProvider-ClKwZ-8A.js";import"./useFocusRing-BUeBOB9T.js";import"./Button-sP6EbfUV.js";import"./utils-3NL5k6MD.js";import"./Label-DO3oNf8-.js";import"./Hidden-CNVj1O9n.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./number-LN-ZkhTW.js";import"./I18nProvider-UDqz1BBj.js";import"./useButton-qEEs7uYK.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./getMetaValue-0DfvLMPS.js";import"./useHover-9R4RWvxN.js";import"./FieldError-DOD1FWzb.js";import"./Text-Die52xPO.js";import"./Form-pdnkPNCy.js";import"./useFormValidation-BWh7_wQn.js";import"./ListBox-C7NW3VwU.js";import"./useCollection-wUfEKc5z.js";import"./keyboard-CnDC_pr8.js";import"./FocusScope-Dds1KH0H.js";import"./useEvent-B7TG6soD.js";import"./useControlledState-CB_Dp0WN.js";import"./useLoadMoreSentinel-CXQLMeRD.js";import"./Autocomplete-DfvYa7ls.js";import"./useLocalizedStringFormatter-BptuCW3L.js";import"./SelectionIndicator-nrV6M_Wd.js";import"./useListState-DvAGH91H.js";import"./Dialog-DQBcMw1-.js";import"./Heading-nNja1oqE.js";import"./useOverlayTriggerState-DjuoS1Pd.js";import"./VisuallyHidden-CkIztYT8.js";import"./animation-C2Y7bT54.js";import"./useField-Dsdiaa5J.js";import"./useFormReset-DfraqcsO.js";import"./Input-Dhy4GcVV.js";import"./SearchField-DeCQnpGL.js";import"./useTextField-CbfIhMM7.js";import"./useFilter-D15kPKvR.js";import"./useCollectionAdapter-CdBW4XNI.js";import"./Avatar-CvgP19Hk.js";import"./Skeleton-CC6wLH-r.js";import"./FieldLabel-C6kVDvNe.js";import"./FieldError-BZ6bYIV-.js";import"./Popover-B8OJnpqR.js";import"./Text-D_4MEUff.js";import"./ButtonIcon-WhgPGHf-.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
