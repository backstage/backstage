import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DIzYURGG.js";import{T as y}from"./TestRouter-Bg0HDilP.js";import{P as l}from"./PluginHeader-YUaXNRfM.js";import{C as p}from"./Container-De9p7pGG.js";import{T as t}from"./Text-B0Rz9kEX.js";import{B as j}from"./BUIProvider-bcdAyDkx.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CZvxqxY-.js";import"./index-Sc6YPwut.js";import"./utils-FgNK-sm7.js";import"./useObjectRef-FSePOMhg.js";import"./useCollection-BGodZZwQ.js";import"./useFocusRing-TBIsaLVv.js";import"./Hidden-GK-Rjt_t.js";import"./keyboard-CdOHRj_l.js";import"./getMetaValue-Bwz7Cfv8.js";import"./FocusScope-ziO-L8fF.js";import"./useEvent-CviFQiuz.js";import"./I18nProvider-qljaVBei.js";import"./usePress-CRR8KUrm.js";import"./textSelection-E3H70AVl.js";import"./useControlledState-CV0D2RHG.js";import"./Link-CycA06Yt.js";import"./useLink-BfG7itBK.js";import"./useHover-D7PZX99R.js";import"./useLocalizedStringFormatter-B_49vyGG.js";import"./Button-DrjIzIEp.js";import"./Label-Ctqo5m3A.js";import"./useLabel-DdQ5fd5f.js";import"./useLabels-QXAi95_M.js";import"./number-DUPvdnAc.js";import"./useButton-BWF_qycm.js";import"./Menu-XRo8jRne.js";import"./Autocomplete-BIIUzVdf.js";import"./useLoadMoreSentinel-dyMibPr5.js";import"./Input-D4_OaF__.js";import"./ListBox-YCC9Dhdl.js";import"./SelectionIndicator-BH9Omm11.js";import"./Text-CI3B43TC.js";import"./useListState-DfqqpD7C.js";import"./Dialog-BbhrC2kI.js";import"./Heading-CuqtENwd.js";import"./useOverlayTriggerState-CnFofK7I.js";import"./VisuallyHidden-qp02tHbM.js";import"./animation-1Eru09Ur.js";import"./SearchField-hkx5WuIE.js";import"./FieldError-Dz1nxYLj.js";import"./Form-CTHDs5z1.js";import"./useFormValidation-BxEH0CKc.js";import"./useTextField-BJ6Jvvlh.js";import"./useField-CYgnpRXP.js";import"./useFormReset-BnP59B3r.js";import"./Virtualizer-BnKGnUwE.js";import"./useFilter-Li8UvbFp.js";import"./getNodeText-DyOaWIjn.js";import"./BUIRoutingProvider-BiA2ICQv.js";import"./Link-BRL4a9Da.js";import"./Tooltip-BHM6Tfn6.js";import"./useTooltipTriggerState-v6SagDyi.js";import"./VisuallyHidden-DIcdgDAe.js";import"./Tabs-BQns-GTx.js";import"./useHasTabbableChild-Rsqe_Bgk.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
