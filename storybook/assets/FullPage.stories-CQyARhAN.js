import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-BlsQALJt.js";import{T as y}from"./TestRouter-DroN-TRa.js";import{P as l}from"./PluginHeader-Dz-073LT.js";import{C as p}from"./Container-DolEa9pr.js";import{T as t}from"./Text-BUW4buxS.js";import{B as j}from"./BUIProvider-USUFaPIa.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BgevpaSF.js";import"./index-Dvlul1XW.js";import"./utils-DhCTgjKc.js";import"./useObjectRef-C-PaOWek.js";import"./useCollection-Bornvkbo.js";import"./CollectionBuilder-Bw8_2A04.js";import"./filterDOMProps-DJ9FDx8P.js";import"./openLink-DVq0sGc2.js";import"./Hidden-DXJcQnBi.js";import"./keyboard-BY3ZhELh.js";import"./getMetaValue-BDK8c999.js";import"./FocusScope-D5evHxdc.js";import"./useEvent-BACrYZtd.js";import"./useFocusRing-CXx5C-tO.js";import"./I18nProvider-DaLYAJ2W.js";import"./usePress-BzC7Lco5.js";import"./textSelection-BTb7mPY-.js";import"./useControlledState-BsBbttZv.js";import"./Link-CZUaUidV.js";import"./useLink-DFWXZAZU.js";import"./useHover-DnsSLGHH.js";import"./useLocalizedStringFormatter-0KikILfZ.js";import"./Button-B2ypuVEg.js";import"./Label-CJg8VzeF.js";import"./useLabel-ByC4Ex2X.js";import"./useLabels-C6hfL6xH.js";import"./number-BU7AL9Ha.js";import"./useButton-CsXA3phW.js";import"./Menu-DFJeliLI.js";import"./Autocomplete-DhTZqsYR.js";import"./useLoadMoreSentinel-2e6HYSiM.js";import"./Input-DmE2BHqw.js";import"./ListBox-BG-c-9k3.js";import"./SelectionIndicator-BWmjQyfw.js";import"./Separator-C80H9OsL.js";import"./Text-Dh23as0z.js";import"./useListState-aLmh2CNc.js";import"./Dialog-DUT7JGxO.js";import"./Heading-D-aT4tnG.js";import"./useOverlayTriggerState-VohiCDOk.js";import"./VisuallyHidden-DM1tgbIj.js";import"./animation-CXfdrkBG.js";import"./SearchField-ChqY6PoD.js";import"./FieldError-DmSBqSQr.js";import"./Form-DIvNlJR3.js";import"./useFormValidation-C2FkspeQ.js";import"./useTextField-BxelNxHn.js";import"./useField-SroiQ33-.js";import"./useFormReset-MRDvmw-j.js";import"./Virtualizer-zS-jX-dU.js";import"./useFilter-DaE_n0Wb.js";import"./getNodeText-B3gM8hJ2.js";import"./BUIRoutingProvider-C9OpZLZK.js";import"./Link-CqLgd9eN.js";import"./Tooltip-D7vbWSRw.js";import"./useTooltipTriggerState-D6I2UTfC.js";import"./VisuallyHidden-sSkvBj3q.js";import"./Tabs-CNm5w7oG.js";import"./useHasTabbableChild-CxqCPS1P.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
